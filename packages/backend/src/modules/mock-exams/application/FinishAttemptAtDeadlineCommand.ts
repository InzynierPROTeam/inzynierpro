import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/public.js'

import * as AttemptClockPolicy from '../domain/AttemptClockPolicy.js'
import { MockExamAttempt } from '../domain/MockExamAttempt.js'
import * as MockExamAttemptDecider from '../domain/MockExamAttemptDecider.js'
import { AttemptDeadlineNotReached } from '../domain/MockExamErrors.js'
import { finishAttempt } from './AttemptFinalization.js'
import type { AttemptDeadline } from './ports/AttemptDeadlineScheduler.js'
import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

export const execute = Effect.fn('FinishAttemptAtDeadlineCommand.execute')(function* ({
  attemptId,
  userId,
  deadline,
}: AttemptDeadline) {
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService
  const mockExamAttemptRepository = yield* MockExamAttemptRepository

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLockService.lockUser(userId)

      const locked = yield* mockExamAttemptRepository.lock({ userId, attemptId })
      const now = yield* DateTime.now

      const running = Option.filter(
        locked,
        attempt =>
          MockExamAttempt.guards.InProgress(attempt) &&
          DateTime.isLessThanOrEqualTo(AttemptClockPolicy.deadlineOf(attempt, now), deadline),
      )

      if (Option.isNone(running)) {
        return false
      }

      const events = yield* MockExamAttemptDecider.decide(
        running.value,
        MockExamAttemptDecider.AttemptCommand.cases.Expire.make({ at: now }),
      ).pipe(
        Effect.catchTag(['MockExamAttemptNotInProgress', 'AttemptExpired'], () =>
          Effect.succeed([]),
        ),
      )

      if (events.length === 0) {
        return yield* new AttemptDeadlineNotReached()
      }

      yield* finishAttempt(running.value, events)

      return true
    }),
  )
})
