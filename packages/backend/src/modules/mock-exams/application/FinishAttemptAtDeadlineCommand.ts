import { DateTime, Effect, Option } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as AttemptClockPolicy from '../domain/AttemptClockPolicy.js'
import { MockExamAttempt } from '../domain/MockExamAttempt.js'
import * as MockExamAttemptDecider from '../domain/MockExamAttemptDecider.js'
import { AttemptDeadlineNotReached } from '../domain/MockExamErrors.js'
import { finishAttempt } from './AttemptFinalization.js'
import type { AttemptDeadline } from './ports/AttemptDeadlineScheduler.js'
import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

export const execute = Effect.fn('MockExams.FinishAttemptAtDeadlineCommand.execute')(function* ({
  deadline,
  ...key
}: AttemptDeadline) {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks
  const mockExamAttemptRepository = yield* MockExamAttemptRepository

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLocks.lockUser(key.userId)

      const locked = yield* mockExamAttemptRepository.lock(key)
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
        MockExamAttemptDecider.AttemptCommand.Expire({ at: now }),
      )

      if (events.length === 0) {
        return yield* new AttemptDeadlineNotReached()
      }

      yield* finishAttempt(running.value, events)

      return true
    }),
  )
})
