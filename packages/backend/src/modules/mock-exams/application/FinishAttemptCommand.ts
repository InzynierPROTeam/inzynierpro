import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  abandonedAttempt,
  finishedAttempt,
  type MockExamAttemptId,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { noLearningRewards } from '~backend/modules/learning-xp/domain/LearningRewardModel.js'
import { AttemptEndingService } from '~backend/modules/mock-exams/application/AttemptEndingService.js'
import { MockExamAttemptNotInProgress } from '~backend/modules/mock-exams/domain/Errors.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

import { CurrentAttemptService } from './CurrentAttemptService.js'

export const finishAttempt = Effect.fn('MockExams.finishAttempt')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  attemptId: MockExamAttemptId,
) {
  yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })
  const transaction = yield* Transaction
  const currentAttemptService = yield* CurrentAttemptService

  return yield* transaction.run(
    Effect.gen(function* () {
      const attemptEndingService = yield* AttemptEndingService

      const clock = yield* attemptEndingService.lockAttemptForEnding(userId, pathId, attemptId)

      if (Option.isNone(clock)) {
        return Option.none()
      }

      if (clock.value.status === abandonedAttempt) {
        return yield* new MockExamAttemptNotInProgress()
      }

      const rewards =
        clock.value.status === finishedAttempt
          ? noLearningRewards
          : yield* attemptEndingService.endLockedAttempt(
              userId,
              pathId,
              attemptId,
              clock.value,
              yield* DateTime.now,
            )

      const attempt = yield* currentAttemptService.find(userId, pathId, attemptId)

      return Option.map(attempt, finished => ({ attempt: finished, rewards }))
    }),
  )
})
