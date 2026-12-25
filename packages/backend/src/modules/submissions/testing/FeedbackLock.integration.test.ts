import { expect } from '@effect/vitest'
import { Effect } from 'effect'
import { examFeedback } from '~backend/database/tables/submissions.js'
import { UserLocks } from '~backend/modules/identity/public.js'
import * as Learners from '~backend/modules/preparation/testing/Learners.js'
import { examConfiguration, examRuntime } from '~backend/testing/ExamContent.js'
import { lockTableWrites, overlap, overlapInTurn } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as SaveExamFeedbackCommand from '../application/SaveExamFeedbackCommand.js'
import { unansweredExamFeedback } from '../domain/ExamFeedback.js'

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

    it.effect('keeps a change of the account waiting until the step is saved', () =>
      Effect.gen(function* () {
        const { params, userId } = yield* Learners.onboardedLearner(examConfiguration)

        const save = SaveExamFeedbackCommand.execute({
          userId,
          pathId: params.qualificationPathId,
          examSessionId: Learners.seededSession,
          examPart: 'written',
          step: 'result',
          answers: unansweredExamFeedback,
        })

        const [, [saved]] = yield* overlapInTurn(
          lockTableWrites(examFeedback),
          save,
          UserLocks.use(userLocks => userLocks.lockUser(userId)),
        )

        expect(saved.feedback.nextStep).toBe('difficulty')
      }),
    )
  })
})
