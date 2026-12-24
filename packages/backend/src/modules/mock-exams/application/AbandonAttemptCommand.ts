import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/public.js'

import type { AttemptKey } from '../domain/MockExamAttempt.js'
import { AttemptCommand } from '../domain/MockExamAttemptDecider.js'
import { refuseExpired } from './AttemptExpiry.js'
import { transitionAttempt } from './AttemptTransition.js'
import { readStoredAttemptView } from './AttemptView.js'

export const execute = Effect.fn('AbandonAttemptCommand.execute')(function* (key: AttemptKey) {
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService

  const abandon = userLockService
    .lockUser(key.userId)
    .pipe(
      Effect.andThen(transitionAttempt(key, at => AttemptCommand.cases.Abandon.make({ at }))),
      Effect.andThen(readStoredAttemptView(key)),
    )

  return yield* transaction.run(abandon).pipe(refuseExpired(transaction, key))
})
