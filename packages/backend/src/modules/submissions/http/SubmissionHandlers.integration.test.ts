import { expect } from '@effect/vitest'
import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import type { ExamFeedbackAnswers } from '@inzpro/api-contracts/modules/submissions/requests'
import { Cursor } from '@inzpro/domain/common/pagination'
import {
  ExamDifficulty,
  ExamFeedbackOpinion,
  NpsScore,
} from '@inzpro/domain/modules/submissions/exam-feedback'
import { DateTime, Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import * as Learners from '~backend/modules/preparation/testing/Learners.js'
import * as Qualifications from '~backend/modules/qualifications/layers.js'
import { anonymousClient } from '~backend/modules/qualifications/testing/CatalogueVisitor.js'
import { BusinessClock } from '~backend/testing/BusinessClock.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

const beforeWrittenExam = DateTime.makeUnsafe('2031-11-05T22:59:00.000Z')

const betweenExams = DateTime.makeUnsafe('2031-11-13T12:00:00.000Z')

const addFeedbackSession = Transaction.use(transaction =>
  transaction.run(
    QualificationFixtures.addExamSession({
      generalChamberId: Learners.engineersChamber,
      name: 'Feedback session',
      isConfirmed: true,
      writtenAt: DateTime.makeUnsafe('2031-11-06T07:00:00.000Z'),
      oralPlanningAt: DateTime.makeUnsafe('2031-11-26T23:00:00.000Z'),
      selectionClosesAt: DateTime.makeUnsafe('2031-12-31T00:00:00.000Z'),
    }),
  ),
)

const unanswered: ExamFeedbackAnswers = {
  declaredResult: null,
  difficulty: null,
  usefulness: null,
  npsScore: null,
  opinion: null,
  opinionQuoteConsent: false,
  suggestions: null,
}

const learnerAfterExam = Effect.fnUntraced(function* (accessScope: 'written' | 'both' = 'both') {
  const businessClock = yield* BusinessClock
  const examSessionId = yield* addFeedbackSession

  yield* businessClock.set(beforeWrittenExam)

  const learner = yield* Learners.onboardedLearner(
    CompleteOnboardingPayload.make({ ...Learners.configuration(), examSessionId, accessScope }),
  )

  yield* businessClock.set(betweenExams)

  return { ...learner, examSessionId }
})

integration('submission endpoints', shared => {
  shared.layer(onTestDatabase(Qualifications.adapters))(it => {
    it.effect('refuse a guest and a cursor they did not issue', () =>
      Effect.gen(function* () {
        const guest = yield* anonymousClient
        const { client } = yield* signedInVisitor

        const refusedGuest = yield* Effect.flip(guest.Submissions.GetMySubmissions({ query: {} }))

        const refusedCursor = yield* Effect.flip(
          client.Submissions.GetMySubmissions({ query: { cursor: Cursor.make('nonsense') } }),
        )

        expect([refusedGuest._tag, refusedCursor._tag]).toEqual([
          'Unauthenticated',
          'InvalidRequest',
        ])
        expect(yield* client.Submissions.GetMySubmissions({ query: {} })).toEqual({
          data: [],
          meta: { hasMore: false },
        })
      }),
    )

    it.effect('save, dismiss and list the feedback of each exam part', () =>
      Effect.gen(function* () {
        const { client, params, examSessionId } = yield* learnerAfterExam()

        const answers = {
          ...unanswered,
          difficulty: ExamDifficulty.make(4),
          npsScore: NpsScore.make(9),
          opinion: ExamFeedbackOpinion.make('Pomogło.'),
        }

        const written = { ...params, examPart: 'written' as const }

        const { parts } = yield* client.Submissions.GetExamFeedback({ params })

        expect(parts).toMatchObject([
          {
            examPart: 'written',
            examSession: { id: examSessionId, name: 'Feedback session' },
            isAfterExam: true,
            answers: unanswered,
            nextStep: 'result',
          },
          { examPart: 'oral', isAfterExam: false, isCompleted: false },
        ])

        const saved = yield* client.Submissions.SaveExamFeedback({
          params: written,
          payload: { examSessionId, step: 'opinion', answers },
        })

        const repeated = yield* client.Submissions.SaveExamFeedback({
          params: written,
          payload: { examSessionId, step: 'opinion', answers },
        })

        const dismissed = yield* client.Submissions.DismissExamFeedback({
          params: written,
          payload: { examSessionId },
        })

        expect(saved.rewards.badges).toEqual([{ code: 'written_exam_feedback', xp: 50 }])
        expect(repeated.rewards.badges).toEqual([])
        expect(dismissed).toMatchObject({ isDismissed: true, isCompleted: true, answers })
        expect((yield* client.Submissions.GetExamFeedback({ params })).parts).toMatchObject([
          { examPart: 'written', isDismissed: true, isCompleted: true, answers },
          { examPart: 'oral', isDismissed: false, answers: unanswered },
        ])
      }),
    )

    it.effect('refuse another session, a part outside the scope and a stranger', () =>
      Effect.gen(function* () {
        const { client, params, examSessionId } = yield* learnerAfterExam('written')
        const stranger = yield* signedInVisitor
        const written = { ...params, examPart: 'written' as const }
        const payload = { examSessionId, step: 'result' as const, answers: unanswered }

        const refusals = yield* Effect.all(
          [
            client.Submissions.SaveExamFeedback({
              params: written,
              payload: { ...payload, examSessionId: Learners.seededSession },
            }),
            client.Submissions.DismissExamFeedback({
              params: written,
              payload: { examSessionId: Learners.seededSession },
            }),
            client.Submissions.DismissExamFeedback({
              params: { ...params, examPart: 'oral' },
              payload: { examSessionId },
            }),
            stranger.client.Submissions.SaveExamFeedback({ params: written, payload }),
            stranger.client.Submissions.GetExamFeedback({ params }),
          ],
          { mode: 'result' },
        )

        expect(refusals.map(Learners.tagOf)).toEqual([
          'ExamFeedbackSessionNotCurrent',
          'ExamFeedbackSessionNotCurrent',
          'PathAccessDenied',
          'PathAccessDenied',
          'PathAccessDenied',
        ])
        expect((yield* client.Submissions.GetExamFeedback({ params })).parts).toMatchObject([
          { examPart: 'written', isDismissed: false, answers: unanswered },
        ])
      }),
    )
  })
})
