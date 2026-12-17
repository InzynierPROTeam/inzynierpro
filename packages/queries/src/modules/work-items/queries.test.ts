import { PageNumber } from '@inzpro/domain/common/pagination'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { withQueryClient } from '~queries/test/query-client.js'

import {
  getEditionReviewQueryOptions,
  getReferenceCheckQueryOptions,
  listEditionReviewChangesQueryOptions,
  listWorkItemsQueryOptions,
} from './queries.js'

test('account and filter isolate queue pages', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/work-items',
        HttpServerResponse.jsonUnsafe({
          data: [],
          meta: { total: 0, page: 1, limit: 20, offset: 0 },
        }),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const user = UserId.make(SecureRandom.uuidV7Unsafe())
        const list = listWorkItemsQueryOptions(httpClient, user, { query: { assignee: 'me' } })
        await client.query(list)
        expect(client.getQueryData(list.queryKey)).toBeDefined()
        expect(
          client.getQueryData(listWorkItemsQueryOptions(httpClient, user, { query: {} }).queryKey),
        ).toBeUndefined()
        expect(
          client.getQueryData(
            listWorkItemsQueryOptions(httpClient, UserId.make(SecureRandom.uuidV7Unsafe()), {
              query: { assignee: 'me' },
            }).queryKey,
          ),
        ).toBeUndefined()
      }),
  ))

test('caches the summary and each comparison page for the selected review', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/work-items/:id/edition-review',
        HttpServerResponse.jsonUnsafe({
          editionId: '21000000-0000-7000-8000-000000000001',
          buildId: '21000000-0000-7000-8000-000000000002',
          label: 'Prawo budowlane',
          unitCount: 471,
          amendingActs: ['DU/2025/1080'],
          addedCount: 1,
          changedCount: 20,
          removedCount: 0,
          warnings: [],
        }),
      ),
      HttpRouter.route(
        'GET',
        '/api/v1/admin/work-items/:id/edition-review/changes',
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          const page = new URL(request.url, 'http://localhost').searchParams.get('page')
          expect(page).toBe('2')

          return HttpServerResponse.jsonUnsafe({
            data: [],
            meta: { total: 20, page: 2, limit: 20, offset: 20 },
          })
        }),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const user = UserId.make(SecureRandom.uuidV7Unsafe())
        const params = { id: WorkItemId.make(SecureRandom.uuidV7Unsafe()) }
        const summary = getEditionReviewQueryOptions(httpClient, user, { params })

        const second = listEditionReviewChangesQueryOptions(httpClient, user, {
          params,
          query: { page: PageNumber.make(2) },
        })

        await client.query(summary)
        await client.query(second)
        expect(client.getQueryData(summary.queryKey)).toMatchObject({ changedCount: 20 })
        expect(client.getQueryData(second.queryKey)).toMatchObject({ meta: { page: 2 } })
        const first = listEditionReviewChangesQueryOptions(httpClient, user, { params, query: {} })
        expect(client.getQueryData(first.queryKey)).toBeUndefined()
      }),
  ))

test('loads reference comparison details into the account queue cache', () => {
  const params = { id: WorkItemId.make(SecureRandom.uuidV7Unsafe()) }
  const user = UserId.make(SecureRandom.uuidV7Unsafe())

  const response = {
    beforeLabel: 'Original edition',
    afterLabel: 'New edition',
    canResolve: false,
    verification: null,
    fragments: [],
  }

  return withHttpServer(
    [
      HttpRouter.route(
        'GET',
        `/api/v1/admin/work-items/${params.id}/reference-check`,
        HttpServerResponse.jsonUnsafe(response),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const options = getReferenceCheckQueryOptions(httpClient, user, { params })

        expect(await client.query(options)).toEqual(response)
        expect(client.getQueryData(options.queryKey)).toEqual(response)
      }),
  )
})
