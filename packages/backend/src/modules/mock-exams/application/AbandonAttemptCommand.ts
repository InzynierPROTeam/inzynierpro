import { Effect } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { AttemptKey } from '../domain/MockExamAttempt.js'
import { AttemptCommand } from '../domain/MockExamAttemptDecider.js'
import { refuseExpired } from './AttemptExpiry.js'
import { transitionAttempt } from './AttemptTransition.js'
import { readStoredAttemptView } from './AttemptView.js'

export const execute = Effect.fn('MockExams.AbandonAttemptCommand.execute')(function* (
  key: AttemptKey,
) {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks

  const abandon = userLocks
    .lockUser(key.userId)
    .pipe(
      Effect.andThen(transitionAttempt(key, at => AttemptCommand.Abandon({ at }))),
      Effect.andThen(readStoredAttemptView(key)),
    )

  return yield* transaction.run(abandon).pipe(refuseExpired(transaction, key))
})
