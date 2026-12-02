import { PathParams } from '@inzpro/api-contracts/modules/preparation/requests'
import { QuestionAlreadyReported } from '@inzpro/api-contracts/modules/submissions/errors'
import {
  ReportQuestionPayload,
  SubmitRecalledQuestionSetPayload,
} from '@inzpro/api-contracts/modules/submissions/requests'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'
import {
  getMySubmissions,
  reportQuestion,
  submitRecalledQuestionSet,
} from '~api-client/modules/submissions.js'

const pathId = Schema.decodeSync(PathParams.fields.qualificationPathId)(
  '10000000-0000-4000-8000-000000000001',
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
  examSessionId: '90000000-0000-4000-8000-000000000001',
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

test('my submissions are read as a cursor page', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/submissions/mine',
        HttpServerResponse.jsonUnsafe({
          data: [recalledSet, submission],
          meta: { hasMore: false },
        }),
      ),
    ],
    async ({ httpClient }) => {
      expect(await runApi(getMySubmissions({ query: {} }), httpClient)).toEqual({
        data: [recalledSet, submission],
        meta: { hasMore: false },
      })
    },
  ))
