import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { AttemptEndingService } from '~api/modules/mock-exams/application/attempt-ending.service.js'
import { isDueToExpire } from '~api/modules/mock-exams/domain/mock-exam-clock.rules.js'

export const finishAttemptIfExpired = Effect.fn('MockExams.finishAttemptIfExpired')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  attemptId: MockExamAttemptId,
) {
  const transaction = yield* Transaction

  yield* transaction.run(
    Effect.gen(function* () {
      const attemptEndingService = yield* AttemptEndingService

      const clock = yield* attemptEndingService.lockAttemptForEnding(userId, pathId, attemptId)
      const now = yield* DateTime.now

      if (Option.isSome(clock) && isDueToExpire(clock.value, now)) {
        yield* attemptEndingService.endLockedAttempt(userId, pathId, attemptId, clock.value, now)
      }
    }),
  )
})
