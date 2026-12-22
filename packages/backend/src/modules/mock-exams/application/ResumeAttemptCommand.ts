import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import * as AttemptClockPolicy from '../domain/AttemptClockPolicy.js'
import type { AttemptKey } from '../domain/MockExamAttempt.js'
import { AttemptCommand } from '../domain/MockExamAttemptDecider.js'
import { MockExamAttemptNotInProgress } from '../domain/MockExamErrors.js'
import { expireAttempt } from './AttemptFinalization.js'
import { transitionAttempt } from './AttemptTransition.js'
import { AttemptDeadlineScheduler } from './ports/AttemptDeadlineScheduler.js'

export const execute = Effect.fn('ResumeAttemptCommand.execute')(function* (key: AttemptKey) {
  const transaction = yield* Transaction
  const attemptDeadlineScheduler = yield* AttemptDeadlineScheduler

  const resume = Effect.gen(function* () {
    const resumed = yield* transitionAttempt(key, at => AttemptCommand.cases.Resume.make({ at }))

    if (Option.isSome(resumed)) {
      yield* attemptDeadlineScheduler.schedule({
        attemptId: key.attemptId,
        userId: key.userId,
        deadline: AttemptClockPolicy.deadlineOf(resumed.value, yield* DateTime.now),
      })
    }
  })

  yield* transaction
    .run(resume)
    .pipe(
      Effect.catchTag('AttemptExpired', () =>
        transaction
          .run(expireAttempt(key))
          .pipe(Effect.andThen(Effect.fail(new MockExamAttemptNotInProgress()))),
      ),
    )
})
