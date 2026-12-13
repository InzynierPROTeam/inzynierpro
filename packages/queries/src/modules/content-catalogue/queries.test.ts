import { UserId } from '@inzpro/domain/modules/identity/user'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { withHttpServer } from '@inzpro/testing/http'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { withQueryClient } from '~queries/test/query-client.js'

import { contentCatalogueKeys } from './keys.js'
import { listQuestionPathChangesQueryOptions } from './queries.js'

test('invalidating a question refreshes its reads and leaves other questions', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/written-questions/:questionId/path-changes',
        HttpServerResponse.jsonUnsafe({
          data: [],
          meta: { total: 0, page: 1, limit: 20, offset: 0 },
        }),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const userId = UserId.make(crypto.randomUUID())

        const changes = () =>
          listQuestionPathChangesQueryOptions(httpClient, userId, {
            params: { questionId: WrittenQuestionId.make(crypto.randomUUID()) },
            query: {},
          })

        const edited = changes()
        const other = changes()

        await client.query(edited)
        await client.query(other)
        await client.invalidateQueries({
          queryKey: contentCatalogueKeys.question(userId, edited.queryKey[4]),
        })

        expect(client.getQueryState(edited.queryKey)?.isInvalidated).toBe(true)
        expect(client.getQueryState(other.queryKey)?.isInvalidated).toBe(false)
      }),
  ))
