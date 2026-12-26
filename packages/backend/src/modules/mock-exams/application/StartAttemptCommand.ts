import type { UserId } from '@inzpro/domain/modules/identity/user'
import { noExamBlueprint } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Duration, Effect, Option, Random } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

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

export const execute = Effect.fn('MockExams.StartAttemptCommand.execute')(function* ({
  userId,
  pathId,
}: Input) {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks
  const mockExamAttemptReader = yield* MockExamAttemptReader
  const examBlueprintReader = yield* ExamBlueprintReader
  const preparationAccess = yield* PreparationAccess

  yield* preparationAccess.require(userId, pathId, { part: writtenExamAccess })

  const start = Effect.gen(function* () {
    yield* userLocks.lockUser(userId)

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
      userId,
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
