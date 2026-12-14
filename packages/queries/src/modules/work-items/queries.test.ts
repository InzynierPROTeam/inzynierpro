import { UserId } from '@inzpro/domain/modules/identity/user'
import { withHttpServer } from '@inzpro/testing/http'
import { SecureRandom } from 'effect/crypto'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { withQueryClient } from '~queries/test/query-client.js'

import { listWorkItemsQueryOptions } from './queries.js'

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
