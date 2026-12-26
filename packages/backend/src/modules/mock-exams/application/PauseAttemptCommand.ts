import { Effect } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { AttemptKey } from '../domain/MockExamAttempt.js'
import { AttemptCommand } from '../domain/MockExamAttemptDecider.js'
import { refuseExpired } from './AttemptExpiry.js'
import { transitionAttempt } from './AttemptTransition.js'
import { readStoredAttemptView } from './AttemptView.js'

export const execute = Effect.fn('MockExams.PauseAttemptCommand.execute')(function* (
  key: AttemptKey,
) {
  const transaction = yield* Transaction

  const pause = transitionAttempt(key, at => AttemptCommand.Pause({ at })).pipe(
    Effect.andThen(readStoredAttemptView(key)),
  )

  return yield* transaction.run(pause).pipe(refuseExpired(transaction, key))
})
