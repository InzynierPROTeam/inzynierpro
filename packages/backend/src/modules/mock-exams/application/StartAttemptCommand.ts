import type { UserId } from '@inzpro/domain/modules/identity/user'
import { noExamBlueprint } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Duration, Effect, Option, Random } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/public.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import * as AttemptClockPolicy from '../domain/AttemptClockPolicy.js'
import * as ExamDrawPolicy from '../domain/ExamDrawPolicy.js'
import { MockExamUnavailable } from '../domain/MockExamErrors.js'
import { createAttempt } from './AttemptCreation.js'
import { expireDueAttempt } from './AttemptExpiry.js'
import { type AttemptView, readStoredAttemptView } from './AttemptView.js'
import { requireLockedExamAccess } from './LockedExamAccess.js'
import { ExamBlueprintReader } from './ports/ExamBlueprintReader.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
}

export const execute = Effect.fn('StartAttemptCommand.execute')(function* ({
  userId,
  pathId,
}: Input) {
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService
  const mockExamAttemptReader = yield* MockExamAttemptReader
  const examBlueprintReader = yield* ExamBlueprintReader
  const preparationAccessService = yield* PreparationAccessService

  yield* preparationAccessService.require(userId, pathId, { part: writtenExamAccess })

  const start = Effect.gen(function* () {
    yield* userLockService.lockUser(userId)

    const { goal } = yield* requireLockedExamAccess(userId, pathId)
    const unfinished = yield* mockExamAttemptReader.unfinished(userId, pathId)

    if (Option.isSome(unfinished)) {
      const { attempt } = unfinished.value

      return AttemptClockPolicy.isDue(attempt, yield* DateTime.now)
        ? Option.none()
        : Option.some(yield* readStoredAttemptView({ userId, pathId, attemptId: attempt.id }))
    }

    const blueprint = yield* examBlueprintReader.assignedTo(pathId).pipe(
      Effect.flatMap(
        Option.match({
          onNone: () => Effect.fail(new MockExamUnavailable({ reason: noExamBlueprint })),
          onSome: Effect.succeed,
        }),
      ),
    )

    const candidates = yield* examBlueprintReader.candidates({
      pathId,
      blueprintId: blueprint.id,
      version: blueprint.version,
    })

    const taken = yield* ExamDrawPolicy.takeFromSections(
      blueprint.sections,
      yield* Random.shuffle(candidates),
    )

    const attemptId = yield* createAttempt(
      {
        userId,
        pathId,
        goalVersion: goal.version,
        blueprintId: blueprint.id,
        blueprintVersion: blueprint.version,
        retryOf: Option.none(),
      },
      Duration.minutes(blueprint.durationMinutes),
      yield* Random.shuffle(taken),
    )

    return Option.some(yield* readStoredAttemptView({ userId, pathId, attemptId }))
  })

  const started = yield* expireDueAttempt(transaction, userId, pathId).pipe(
    Effect.andThen(transaction.run(start)),
    Effect.repeat({ until: Option.isSome<AttemptView> }),
  )

  return started.value
})
