import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { AttemptEndingService } from '~api/modules/mock-exams/application/attempt-ending.service.js'
import {
  AttemptDeadlineJob,
  finishAtDeadline,
  retryBeforeDeadline,
} from '~api/modules/mock-exams/domain/attempt-deadline.model.js'
import { AttemptDeadlineNotReached } from '~api/modules/mock-exams/domain/errors.js'
import { deadlineJobAction } from '~api/modules/mock-exams/domain/mock-exam-clock.rules.js'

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
