import { expect } from '@effect/vitest'
import type {
  ReportQuestionPayload,
  SubmitRecalledQuestionSetPayload,
} from '@inzpro/api-contracts/modules/submissions/requests'
import { Uuid } from '@inzpro/domain/common/id'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { AppReportPageUrl, AppReportText } from '@inzpro/domain/modules/submissions/app-report'
import { QuestionReportComment } from '@inzpro/domain/modules/submissions/question-report'
import { RecalledQuestionText } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { ClientVersion } from '@inzpro/domain/modules/submissions/submission'
import { Effect } from 'effect'
import { SecureRandom } from 'effect/crypto'
import * as Learners from '~backend/modules/preparation/testing/Learners.js'
import {
  addExamDocument,
  addExamQuestion,
  examConfiguration,
  examRuntime,
} from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

const clientVersion = ClientVersion.make('web-test')

const chamber = (number: number) =>
  DistrictChamberId.make(`51000000-0000-7000-8000-${String(number).padStart(12, '0')}`)

const submissionId = SecureRandom.SecureRandom.use(secureRandom => secureRandom.uuidV7()).pipe(
  Effect.map(id => Uuid.make(id)),
)

const reportingLearner = Effect.gen(function* () {
  const learner = yield* Learners.onboardedLearner(examConfiguration)
  const documentId = yield* addExamDocument(learner.pathId)
  const question = yield* addExamQuestion(learner.pathId, documentId)

  const report: ReportQuestionPayload = {
    target: { kind: 'written_question', revisionId: QuestionRevisionId.make(question.revisionId) },
    kind: 'unclear_content',
    comment: null,
    location: 'written_session',
    locationId: null,
    clientVersion,
  }

  return { ...learner, report }
})

const oralSet = Effect.gen(function* () {
  return {
    submissionId: yield* submissionId,
    examSessionId: Learners.seededSession,
    districtChamberId: chamber(7),
    examPart: 'oral',
    examDate: null,
    items: [
      {
        text: RecalledQuestionText.make('Omów odbiór robót zanikających.'),
        wordingCertainty: 'verbatim',
        note: null,
      },
    ],
  } satisfies SubmitRecalledQuestionSetPayload
})

const appReport = Effect.gen(function* () {
  return {
    submissionId: yield* submissionId,
    category: 'bug' as const,
    text: AppReportText.make('Czytnik nie przewija strony.'),
    pageUrl: AppReportPageUrl.make('https://app.inzynierpro.pl/zrodla'),
    clientVersion,
  }
})

integration('submission intake endpoints', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('list what a learner sent, newest first across pages', () =>
      Effect.gen(function* () {
        const { client, params, report } = yield* reportingLearner
        const set = yield* oralSet
        const app = yield* appReport

        const reported = yield* client.SubmissionIntake.ReportQuestion({ params, payload: report })

        const sent = yield* client.SubmissionIntake.SubmitRecalledQuestionSet({
          params,
          payload: set,
        })

        const problem = yield* client.SubmissionIntake.SubmitAppReport({ payload: app })
        const limit = PageLimit.make(2)
        const first = yield* client.Submissions.GetMySubmissions({ query: { limit } })

        const second = yield* client.Submissions.GetMySubmissions({
          query: { limit, cursor: first.meta.nextCursor },
        })

        expect(reported).toMatchObject({ status: 'received', kind: 'unclear_content' })
        expect(sent).toMatchObject({
          qualificationPathId: params.qualificationPathId,
          examSession: { id: Learners.seededSession },
          districtChamber: { id: chamber(7) },
          items: set.items,
          status: 'received',
        })
        expect([...first.data, ...second.data]).toEqual([problem, sent, reported])
        expect([first.meta.hasMore, second.meta.hasMore]).toEqual([true, false])
      }),
    )

    it.effect('store a repeated submission once and refuse its id for other content', () =>
      Effect.gen(function* () {
        const { client, params } = yield* reportingLearner
        const set = yield* oralSet
        const app = yield* appReport

        const sendSet = (payload: SubmitRecalledQuestionSetPayload) =>
          client.SubmissionIntake.SubmitRecalledQuestionSet({ params, payload })

        const sent = yield* sendSet(set)
        const problem = yield* client.SubmissionIntake.SubmitAppReport({ payload: app })

        expect(yield* sendSet(set)).toEqual(sent)
        expect(yield* client.SubmissionIntake.SubmitAppReport({ payload: app })).toEqual(problem)

        const refusals = yield* Effect.all(
          [
            sendSet({ ...set, examPart: 'written' }),
            client.SubmissionIntake.SubmitAppReport({ payload: { ...app, category: 'idea' } }),
          ],
          { mode: 'result' },
        )

        expect(refusals.map(Learners.tagOf)).toEqual(['SubmissionIdReused', 'SubmissionIdReused'])
        expect((yield* client.Submissions.GetMySubmissions({ query: {} })).data).toHaveLength(2)
      }),
    )

    it.effect('name what is wrong with a report or a set', () =>
      Effect.gen(function* () {
        const { client, params, report } = yield* reportingLearner
        const stranger = yield* signedInVisitor
        const set = yield* oralSet

        const send = (payload: ReportQuestionPayload) =>
          client.SubmissionIntake.ReportQuestion({ params, payload })

        const sendSet = (payload: SubmitRecalledQuestionSetPayload) =>
          client.SubmissionIntake.SubmitRecalledQuestionSet({ params, payload })

        yield* send(report)

        const refusals = yield* Effect.all(
          [
            send(report),
            send({ ...report, kind: 'other' }),
            send({
              ...report,
              target: {
                kind: 'written_question',
                revisionId: QuestionRevisionId.make(yield* submissionId),
              },
            }),
            stranger.client.SubmissionIntake.ReportQuestion({ params, payload: report }),
            stranger.client.SubmissionIntake.SubmitRecalledQuestionSet({ params, payload: set }),
            sendSet({
              ...set,
              examSessionId: ExamSessionId.make('90000000-0000-7000-8000-000000000002'),
            }),
            sendSet({ ...set, districtChamberId: chamber(23) }),
          ],
          { mode: 'result' },
        )

        expect(refusals.map(Learners.tagOf)).toEqual([
          'QuestionAlreadyReported',
          'QuestionReportCommentRequired',
          'QuestionReportTargetNotFound',
          'PathAccessDenied',
          'PathAccessDenied',
          'RecalledQuestionSetContextInvalid',
          'RecalledQuestionSetContextInvalid',
        ])
        expect(
          yield* send({
            ...report,
            kind: 'other',
            comment: QuestionReportComment.make('Literówka w treści.'),
          }),
        ).toMatchObject({ comment: 'Literówka w treści.' })
      }),
    )

    it.effect('refuse a set over the daily limit', () =>
      Effect.gen(function* () {
        const { client, params } = yield* reportingLearner

        const outcomes = yield* Effect.forEach(Array.from({ length: 6 }), () =>
          oralSet.pipe(
            Effect.flatMap(payload =>
              client.SubmissionIntake.SubmitRecalledQuestionSet({ params, payload }),
            ),
            Effect.result,
          ),
        )

        expect(outcomes.map(Learners.tagOf)).toEqual([
          'done',
          'done',
          'done',
          'done',
          'done',
          'RateLimitExceeded',
        ])
      }),
    )
  })
})
