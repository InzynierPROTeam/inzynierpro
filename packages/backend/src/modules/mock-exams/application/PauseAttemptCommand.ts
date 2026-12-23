import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import type { AttemptKey } from '../domain/MockExamAttempt.js'
import { AttemptCommand } from '../domain/MockExamAttemptDecider.js'
import { refuseExpired } from './AttemptExpiry.js'
import { transitionAttempt } from './AttemptTransition.js'

export const execute = Effect.fn('PauseAttemptCommand.execute')(function* (key: AttemptKey) {
  const transaction = yield* Transaction

  yield* transaction
    .run(transitionAttempt(key, at => AttemptCommand.cases.Pause.make({ at })))
    .pipe(refuseExpired(transaction, key))
})
