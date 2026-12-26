import { DateTime, Effect, Option } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { AttemptKey } from '../domain/MockExamAttempt.js'
import * as MockExamAttemptDecider from '../domain/MockExamAttemptDecider.js'
import { AttemptCommand } from '../domain/MockExamAttemptDecider.js'
import { finishAttempt } from './AttemptFinalization.js'
import { readStoredAttemptView } from './AttemptView.js'
import { requireLockedExamAccess } from './LockedExamAccess.js'
import { MockExamAttemptNotFound } from './MockExamApplicationErrors.js'
import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

export const execute = Effect.fn('MockExams.FinishAttemptCommand.execute')(function* (
  key: AttemptKey,
) {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks
  const mockExamAttemptRepository = yield* MockExamAttemptRepository

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLocks.lockUser(key.userId)
      yield* requireLockedExamAccess(key.userId, key.pathId)

      const locked = yield* mockExamAttemptRepository.lock(key)

      if (Option.isNone(locked)) {
        return yield* new MockExamAttemptNotFound()
      }

      const events = yield* MockExamAttemptDecider.decide(
        locked.value,
        AttemptCommand.Submit({ at: yield* DateTime.now }),
      )

      const rewards = yield* finishAttempt(locked.value, events)

      return { rewards, attempt: yield* readStoredAttemptView(key) }
    }),
  )
})
