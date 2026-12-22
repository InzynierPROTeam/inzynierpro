import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { AttemptEndingService } from '~backend/modules/mock-exams/application/AttemptEndingService.js'
import {
  AttemptDeadlineJob,
  finishAtDeadline,
  retryBeforeDeadline,
} from '~backend/modules/mock-exams/domain/AttemptDeadlineModel.js'
import { AttemptDeadlineNotReached } from '~backend/modules/mock-exams/domain/Errors.js'
import { deadlineJobAction } from '~backend/modules/mock-exams/domain/MockExamClockRules.js'

export const finishAttemptAtDeadline = Effect.fn('MockExams.finishAttemptAtDeadline')(function* (
  job: AttemptDeadlineJob,
) {
  const transaction = yield* Transaction

  yield* transaction.run(
    Effect.gen(function* () {
      const attemptEndingService = yield* AttemptEndingService

      const clock = yield* attemptEndingService.lockAttemptForEnding(
        job.userId,
        job.qualificationPathId,
        job.attemptId,
      )

      if (Option.isNone(clock)) {
        return
      }

      const now = yield* DateTime.now
      const action = deadlineJobAction(clock.value, job.deadline, now)

      if (action === retryBeforeDeadline) {
        return yield* new AttemptDeadlineNotReached()
      }

      if (action === finishAtDeadline) {
        yield* attemptEndingService.endLockedAttempt(
          job.userId,
          job.qualificationPathId,
          job.attemptId,
          clock.value,
          now,
        )
      }
    }),
  )
})
