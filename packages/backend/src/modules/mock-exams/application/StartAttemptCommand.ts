import type { UserId } from '@inzpro/domain/modules/identity/user'
import { noExamBlueprint } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Duration, Effect, Option, Random } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/public.js'

import * as ExamDrawPolicy from '../domain/ExamDrawPolicy.js'
import { MockExamUnavailable } from '../domain/MockExamErrors.js'
import { createAttempt } from './AttemptCreation.js'
import { expireAttempt, findDueAttempt } from './AttemptFinalization.js'
import { requireExamAccess } from './ExamAccess.js'
import { requireLockedExamAccess } from './LockedExamAccess.js'
import { ExamBlueprintReader } from './ports/ExamBlueprintReader.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'

export const execute = Effect.fn('StartAttemptCommand.execute')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService
  const mockExamAttemptReader = yield* MockExamAttemptReader
  const examBlueprintReader = yield* ExamBlueprintReader

  yield* requireExamAccess(userId, pathId)

  const due = yield* findDueAttempt(userId, pathId)

  if (Option.isSome(due)) {
    yield* transaction.run(expireAttempt({ userId, pathId, attemptId: due.value.id }))
  }

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLockService.lockUser(userId)

      const { goal } = yield* requireLockedExamAccess(userId, pathId)
      const unfinished = yield* mockExamAttemptReader.unfinished(userId, pathId)

      if (Option.isSome(unfinished)) {
        return unfinished.value.attempt.id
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

      return yield* createAttempt(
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
    }),
  )
})
