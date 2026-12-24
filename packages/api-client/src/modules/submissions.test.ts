import { PathParams } from '@inzpro/api-contracts/modules/preparation/requests'
import {
  ExamFeedbackSessionNotCurrent,
  QuestionAlreadyReported,
} from '@inzpro/api-contracts/modules/submissions/errors'
import {
  DismissExamFeedbackPayload,
  ReportQuestionPayload,
  SaveExamFeedbackPayload,
  SubmitAppReportPayload,
  SubmitRecalledQuestionSetPayload,
} from '@inzpro/api-contracts/modules/submissions/requests'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'
import {
  dismissExamFeedback,
  getExamFeedback,
  getMySubmissions,
  reportQuestion,
  saveExamFeedback,
  submitAppReport,
  submitRecalledQuestionSet,
} from '~api-client/modules/submissions.js'

const pathId = Schema.decodeSync(PathParams.fields.qualificationPathId)(
  '10000000-0000-7000-8000-000000000001',
)

const payload = {
  target: { kind: 'written_question', revisionId: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a' },
  kind: 'wrong_answer',
  comment: null,
  location: 'written_session',
  locationId: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6b',
  clientVersion: 'web-test',
} satisfies typeof ReportQuestionPayload.Encoded

const submission = {
  type: 'question_report',
  id: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6c',
  qualificationPathId: pathId,
  kind: 'wrong_answer',
  question: {
    kind: 'written_question',
    revisionId: payload.target.revisionId,
    text: 'Ile wynosi minimalna szerokość schodów?',
  },
  comment: null,
  location: 'written_session',
  status: 'received',
  editorReply: null,
  createdAt: '2026-12-01T10:00:00.000Z',
}

const reportUrl = '/api/v1/submissions/paths/:qualificationPathId/question-reports'

test('reporting a question sends the report with its context', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'POST',
        reportUrl,
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          expect(yield* request.json.pipe(Effect.orDie)).toEqual(payload)

          return HttpServerResponse.jsonUnsafe(submission)
        }),
      ),
    ],
    async ({ httpClient }) => {
      expect(
        await runApi(
          reportQuestion({
            params: { qualificationPathId: pathId },
            payload: Schema.decodeSync(ReportQuestionPayload)(payload),
          }),
          httpClient,
        ),
      ).toEqual(submission)
    },
  ))

test('a repeated report fails with QuestionAlreadyReported', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'POST',
        reportUrl,
        HttpServerResponse.jsonUnsafe(
          Schema.encodeSync(QuestionAlreadyReported)(
            new QuestionAlreadyReported({
              type: 'question_already_reported',
              message: 'You already reported this problem with this question.',
            }),
          ),
          { status: 409 },
        ),
      ),
    ],
    async ({ httpClient }) => {
      await expect(
        runApi(
          reportQuestion({
            params: { qualificationPathId: pathId },
            payload: Schema.decodeSync(ReportQuestionPayload)(payload),
          }),
          httpClient,
        ),
      ).rejects.toBeInstanceOf(QuestionAlreadyReported)
    },
  ))

const recalledSetPayload = {
  submissionId: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5c01',
  examSessionId: '90000000-0000-7000-8000-000000000001',
  districtChamberId: null,
  examPart: 'oral',
  examDate: '2027-06-10T22:00:00.000Z',
  items: [{ text: 'Omów zasady odbioru robót.', wordingCertainty: 'unsure', note: 'Druga część.' }],
} satisfies typeof SubmitRecalledQuestionSetPayload.Encoded

const recalledSet = {
  type: 'recalled_question_set',
  id: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6d',
  qualificationPathId: pathId,
  examSession: { id: recalledSetPayload.examSessionId, name: 'Sesja Wiosenna' },
  districtChamber: null,
  examPart: 'oral',
  examDate: recalledSetPayload.examDate,
  items: recalledSetPayload.items,
  status: 'received',
  editorReply: null,
  createdAt: '2026-12-02T10:00:00.000Z',
}

test('submitting a recalled set sends its context and items', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'POST',
        '/api/v1/submissions/paths/:qualificationPathId/recalled-question-sets',
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          expect(yield* request.json.pipe(Effect.orDie)).toEqual(recalledSetPayload)

          return HttpServerResponse.jsonUnsafe(recalledSet)
        }),
      ),
    ],
    async ({ httpClient }) => {
      expect(
        await runApi(
          submitRecalledQuestionSet({
            params: { qualificationPathId: pathId },
            payload: Schema.decodeSync(SubmitRecalledQuestionSetPayload)(recalledSetPayload),
          }),
          httpClient,
        ),
      ).toEqual(recalledSet)
    },
  ))

const appReportPayload = {
  submissionId: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5c02',
  category: 'idea',
  text: 'Przydałby się tryb ciemny w czytniku.',
  pageUrl: 'https://app.inzynierpro.pl/zrodla',
  clientVersion: 'web-test',
} satisfies typeof SubmitAppReportPayload.Encoded

const appReport = {
  type: 'app_report',
  id: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6e',
  category: appReportPayload.category,
  text: appReportPayload.text,
  pageUrl: appReportPayload.pageUrl,
  status: 'received',
  editorReply: null,
  createdAt: '2026-12-02T11:00:00.000Z',
}

test('submitting an app report sends its category, text and context', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'POST',
        '/api/v1/submissions/app-reports',
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          expect(yield* request.json.pipe(Effect.orDie)).toEqual(appReportPayload)

          return HttpServerResponse.jsonUnsafe(appReport)
        }),
      ),
    ],
    async ({ httpClient }) => {
      expect(
        await runApi(
          submitAppReport({ payload: Schema.decodeSync(SubmitAppReportPayload)(appReportPayload) }),
          httpClient,
        ),
      ).toEqual(appReport)
    },
  ))

test('my submissions are read as a cursor page', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/submissions/mine',
        HttpServerResponse.jsonUnsafe({
          data: [appReport, recalledSet, submission],
          meta: { hasMore: false },
        }),
      ),
    ],
    async ({ httpClient }) => {
      expect(await runApi(getMySubmissions({ query: {} }), httpClient)).toEqual({
        data: [appReport, recalledSet, submission],
        meta: { hasMore: false },
      })
    },
  ))

const feedbackPayload = {
  examSessionId: '90000000-0000-7000-8000-000000000017',
  step: 'difficulty',
  answers: {
    declaredResult: 'pending',
    difficulty: 4,
    usefulness: null,
    npsScore: null,
    opinion: null,
    opinionQuoteConsent: false,
    suggestions: null,
  },
} satisfies typeof SaveExamFeedbackPayload.Encoded

const feedback = {
  examPart: 'written',
  examSession: { id: feedbackPayload.examSessionId, name: 'Sesja Nadzwyczajna' },
  isAfterExam: true,
  isDismissed: false,
  isCompleted: false,
  nextStep: 'usefulness',
  answers: feedbackPayload.answers,
}

const feedbackUrl = '/api/v1/submissions/paths/:qualificationPathId/exam-feedback'

test('exam feedback is read for every part of the path', () =>
  withHttpServer(
    [HttpRouter.route('GET', feedbackUrl, HttpServerResponse.jsonUnsafe({ parts: [feedback] }))],
    async ({ httpClient }) => {
      expect(
        await runApi(getExamFeedback({ params: { qualificationPathId: pathId } }), httpClient),
      ).toEqual({ parts: [feedback] })
    },
  ))

test('saving exam feedback sends the answers given so far for the exam part', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'PUT',
        `${feedbackUrl}/written`,
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          expect(yield* request.json.pipe(Effect.orDie)).toEqual(feedbackPayload)

          return HttpServerResponse.jsonUnsafe({
            ...feedback,
            rewards: { badges: [], roundReward: null },
          })
        }),
      ),
    ],
    async ({ httpClient }) => {
      expect(
        await runApi(
          saveExamFeedback({
            params: { qualificationPathId: pathId, examPart: 'written' },
            payload: Schema.decodeSync(SaveExamFeedbackPayload)(feedbackPayload),
          }),
          httpClient,
        ),
      ).toEqual({ ...feedback, rewards: { badges: [], roundReward: null } })
    },
  ))

test('dismissing exam feedback for another session fails with ExamFeedbackSessionNotCurrent', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'PUT',
        `${feedbackUrl}/oral/dismissal`,
        HttpServerResponse.jsonUnsafe(
          Schema.encodeSync(ExamFeedbackSessionNotCurrent)(
            new ExamFeedbackSessionNotCurrent({
              type: 'exam_feedback_session_not_current',
              message: 'Feedback is saved only for the exam session of the current goal.',
            }),
          ),
          { status: 409 },
        ),
      ),
    ],
    async ({ httpClient }) => {
      await expect(
        runApi(
          dismissExamFeedback({
            params: { qualificationPathId: pathId, examPart: 'oral' },
            payload: Schema.decodeSync(DismissExamFeedbackPayload)({
              examSessionId: feedbackPayload.examSessionId,
            }),
          }),
          httpClient,
        ),
      ).rejects.toBeInstanceOf(ExamFeedbackSessionNotCurrent)
    },
  ))
