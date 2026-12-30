import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { withHttpServer } from '@inzpro/testing/http'
import { dehydrate, hydrate } from '@tanstack/react-query'
import { Schema } from 'effect'
import { Effect } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { submissionKeys } from '~queries/modules/submissions/keys.js'
import {
  examFeedbackQueryOptions,
  mySubmissionsInfiniteQueryOptions,
} from '~queries/modules/submissions/queries.js'
import { withQueryClient } from '~queries/test/query-client.js'

const userId = UserId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a')
const otherUserId = UserId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6b')

const submission = (id: string) => ({
  type: 'question_report',
  id,
  qualificationPathId: '10000000-0000-7000-8000-000000000001',
  kind: 'unclear_content',
  question: {
    kind: 'written_question',
    revisionId: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6c',
    text: 'Ile wynosi minimalna szerokość schodów?',
  },
  comment: null,
  location: 'review',
  status: 'resolved',
  editorReply: 'Poprawiliśmy treść pytania.',
  createdAt: '2026-12-01T10:00:00.000Z',
})

const newest = submission('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b70')
const older = submission('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6f')

test('my submissions page by cursor, stay per account and keep dates and replies in the cache', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/submissions/mine',
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          const cursor = new URL(request.url, 'http://localhost').searchParams.get('cursor')

          return HttpServerResponse.jsonUnsafe(
            cursor === null
              ? { data: [newest], meta: { hasMore: true, nextCursor: 'next' } }
              : { data: [older], meta: { hasMore: false } },
          )
        }),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const options = mySubmissionsInfiniteQueryOptions(httpClient, userId, { query: {} })

        const otherAccount = mySubmissionsInfiniteQueryOptions(httpClient, otherUserId, {
          query: {},
        })

        expect(await client.infiniteQuery(options)).toMatchObject({ pages: [{ data: [newest] }] })
        await client.infiniteQuery({ ...options, pages: 2 })
        expect(client.getQueryData(options.queryKey)?.pages.map(page => page.data)).toEqual([
          [newest],
          [older],
        ])

        await client.infiniteQuery(otherAccount)
        await client.invalidateQueries({ queryKey: submissionKeys.account(userId) })
        expect(client.getQueryState(options.queryKey)?.isInvalidated).toBe(true)
        expect(client.getQueryState(otherAccount.queryKey)?.isInvalidated).toBe(false)

        const snapshot = Schema.decodeSync(Schema.fromJsonString(Schema.JsonObject))(
          JSON.stringify(dehydrate(client)),
        )

        await withQueryClient(async browser => {
          hydrate(browser, snapshot)
          expect(browser.getQueryData(options.queryKey)?.pages[0]?.data).toEqual([newest])
        })
      }),
  ))

const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000001')
const otherPathId = QualificationPathId.make('10000000-0000-7000-8000-000000000002')

const writtenFeedback = {
  examPart: 'written',
  examSession: { id: '90000000-0000-7000-8000-000000000017', name: 'Sesja Nadzwyczajna' },
  isAfterExam: true,
  isDismissed: false,
  isCompleted: false,
  nextStep: 'difficulty',
  answers: {
    declaredResult: 'pending',
    difficulty: null,
    usefulness: null,
    npsScore: null,
    opinion: null,
    opinionQuoteConsent: false,
    suggestions: null,
  },
}

test('exam feedback is cached per account and path and refreshed through its path group', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/submissions/paths/:qualificationPathId/exam-feedback',
        HttpServerResponse.jsonUnsafe({ parts: [writtenFeedback] }),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const feedback = (account: UserId, qualificationPathId: QualificationPathId) =>
          examFeedbackQueryOptions(httpClient, account, { params: { qualificationPathId } })

        expect(await client.query(feedback(userId, pathId))).toEqual({ parts: [writtenFeedback] })
        await client.query(feedback(userId, otherPathId))
        await client.query(feedback(otherUserId, pathId))

        await client.invalidateQueries({ queryKey: submissionKeys.examFeedback(userId, pathId) })

        expect(client.getQueryState(feedback(userId, pathId).queryKey)?.isInvalidated).toBe(true)
        expect(client.getQueryState(feedback(userId, otherPathId).queryKey)?.isInvalidated).toBe(
          false,
        )
        expect(client.getQueryState(feedback(otherUserId, pathId).queryKey)?.isInvalidated).toBe(
          false,
        )
      }),
  ))
