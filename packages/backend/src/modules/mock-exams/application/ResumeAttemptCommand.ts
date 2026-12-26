import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as AttemptClockPolicy from '../domain/AttemptClockPolicy.js'
import type { AttemptKey } from '../domain/MockExamAttempt.js'
import { AttemptCommand } from '../domain/MockExamAttemptDecider.js'
import { refuseExpired } from './AttemptExpiry.js'
import { transitionAttempt } from './AttemptTransition.js'
import { readStoredAttemptView } from './AttemptView.js'
import { AttemptDeadlineScheduler } from './ports/AttemptDeadlineScheduler.js'

export const execute = Effect.fn('MockExams.ResumeAttemptCommand.execute')(function* (
  key: AttemptKey,
) {
  const transaction = yield* Transaction
  const attemptDeadlineScheduler = yield* AttemptDeadlineScheduler

  const resume = Effect.gen(function* () {
    const resumed = yield* transitionAttempt(key, at => AttemptCommand.Resume({ at }))

    if (Option.isSome(resumed)) {
      yield* attemptDeadlineScheduler.schedule({
        ...key,
        deadline: AttemptClockPolicy.deadlineOf(resumed.value, yield* DateTime.now),
      })
    }

    return yield* readStoredAttemptView(key)
  })

  return yield* transaction.run(resume).pipe(refuseExpired(transaction, key))
})
