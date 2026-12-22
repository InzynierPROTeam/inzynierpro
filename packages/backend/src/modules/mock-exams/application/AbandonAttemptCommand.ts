import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import type { AttemptKey } from '../domain/MockExamAttempt.js'
import { AttemptCommand } from '../domain/MockExamAttemptDecider.js'
import { MockExamAttemptNotInProgress } from '../domain/MockExamErrors.js'
import { expireAttempt } from './AttemptFinalization.js'
import { transitionAttempt } from './AttemptTransition.js'

export const execute = Effect.fn('AbandonAttemptCommand.execute')(function* (key: AttemptKey) {
  const transaction = yield* Transaction

  yield* transaction
    .run(transitionAttempt(key, at => AttemptCommand.cases.Abandon.make({ at })))
    .pipe(
      Effect.catchTag('AttemptExpired', () =>
        transaction
          .run(expireAttempt(key))
          .pipe(Effect.andThen(Effect.fail(new MockExamAttemptNotInProgress()))),
      ),
    )
})
