import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/public.js'

import type { AttemptKey } from '../domain/MockExamAttempt.js'
import * as MockExamAttemptDecider from '../domain/MockExamAttemptDecider.js'
import { AttemptCommand } from '../domain/MockExamAttemptDecider.js'
import { MockExamAttemptNotInProgress } from '../domain/MockExamErrors.js'
import { finishAttempt } from './AttemptFinalization.js'
import { requireLockedExamAccess } from './LockedExamAccess.js'
import { MockExamAttemptNotFound } from './MockExamApplicationErrors.js'
import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

export const execute = Effect.fn('FinishAttemptCommand.execute')(function* (key: AttemptKey) {
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService
  const mockExamAttemptRepository = yield* MockExamAttemptRepository

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLockService.lockUser(key.userId)
      yield* requireLockedExamAccess(key.userId, key.pathId)

      const locked = yield* mockExamAttemptRepository.lock(key)

      if (Option.isNone(locked)) {
        return yield* new MockExamAttemptNotFound()
      }

      const events = yield* MockExamAttemptDecider.decide(
        locked.value,
        AttemptCommand.cases.Submit.make({ at: yield* DateTime.now }),
      ).pipe(
        Effect.catchTag('AttemptExpired', () => Effect.fail(new MockExamAttemptNotInProgress())),
      )

      return yield* finishAttempt(locked.value, events)
    }),
  )
})
