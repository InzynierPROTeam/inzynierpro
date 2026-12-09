import { UserId } from '@inzpro/domain/modules/identity/user'
import { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { materialUpdateKeys } from '~queries/modules/material-updates/keys.js'
import {
  changedOralQuestionsInfiniteQueryOptions,
  changedWrittenQuestionsInfiniteQueryOptions,
} from '~queries/modules/material-updates/queries.js'
import { withQueryClient } from '~queries/test/query-client.js'

const userId = UserId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a')
const otherUserId = UserId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6b')
const qualificationPathId = QualificationPathId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6c')
const materialUpdateId = MaterialUpdateId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6d')

const writtenQuestion = (questionId: string, change: string) => ({
  questionId,
  change,
  changedAt: '2026-12-08T10:30:00.000Z',
  isWithdrawn: change === 'withdrawn',
  body: 'Jaki jest minimalny spadek dachu?',
  document: { code: 'prawo-budowlane', title: 'Prawo budowlane' },
})

const updated = writtenQuestion('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b70', 'updated')
const withdrawn = writtenQuestion('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b71', 'withdrawn')

const oralQuestion = {
  questionId: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b72',
  change: 'new',
  changedAt: '2026-12-08T10:30:00.000Z',
  isWithdrawn: false,
  body: {
    content: {
      version: 1,
      doc: {
        type: 'doc',
        content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Omów odbiór robót.' }] }],
      },
    },
    assets: [],
  },
  category: { id: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b73', name: 'Odbiory' },
}

test('changed questions of a material update page by cursor per exam part and refresh through the account group', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/paths/0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6c/material-updates/0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6d/written-questions',
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          const cursor = new URL(request.url, 'http://localhost').searchParams.get('cursor')

          return HttpServerResponse.jsonUnsafe(
            cursor === null
              ? { data: [updated], meta: { hasMore: true, nextCursor: 'next' } }
              : { data: [withdrawn], meta: { hasMore: false } },
          )
        }),
      ),
      HttpRouter.route(
        'GET',
        '/api/v1/paths/0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6c/material-updates/0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6d/oral-questions',
        HttpServerResponse.jsonUnsafe({ data: [oralQuestion], meta: { hasMore: false } }),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const req = { params: { qualificationPathId, materialUpdateId }, query: {} }
        const written = changedWrittenQuestionsInfiniteQueryOptions(httpClient, userId, req)
        const oral = changedOralQuestionsInfiniteQueryOptions(httpClient, userId, req)

        const otherWritten = changedWrittenQuestionsInfiniteQueryOptions(
          httpClient,
          otherUserId,
          req,
        )

        await client.infiniteQuery({ ...written, pages: 2 })
        await client.infiniteQuery(oral)
        await client.infiniteQuery(otherWritten)

        expect(client.getQueryData(written.queryKey)?.pages.map(page => page.data)).toEqual([
          [updated],
          [withdrawn],
        ])
        expect(client.getQueryData(oral.queryKey)?.pages[0]?.data).toEqual([oralQuestion])

        await client.invalidateQueries({ queryKey: materialUpdateKeys.account(userId) })

        expect(client.getQueryState(written.queryKey)?.isInvalidated).toBe(true)
        expect(client.getQueryState(oral.queryKey)?.isInvalidated).toBe(true)
        expect(client.getQueryState(otherWritten.queryKey)?.isInvalidated).toBe(false)
      }),
  ))
