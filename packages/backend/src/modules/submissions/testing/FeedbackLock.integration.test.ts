import { expect } from '@effect/vitest'
import { Effect } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import * as Learners from '~backend/modules/preparation/testing/Learners.js'
import { examConfiguration, examRuntime } from '~backend/testing/ExamContent.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

integration('the locks of exam feedback', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('saves a step only after a change of the account in flight', () =>
      Effect.gen(function* () {
        const { client, params, userId } = yield* Learners.onboardedLearner(examConfiguration)

        const [, saved] = yield* overlap(
          UserLocks.use(userLocks => userLocks.lockUser(userId)),
          client.Submissions.SaveExamFeedback({
            params: { ...params, examPart: 'written' },
            payload: {
              examSessionId: Learners.seededSession,
              step: 'result',
              answers: {
                declaredResult: null,
                difficulty: null,
                usefulness: null,
                npsScore: null,
                opinion: null,
                opinionQuoteConsent: false,
                suggestions: null,
              },
            },
          }),
        )

        expect(saved.nextStep).toBe('difficulty')
      }),
    )
  })
})
