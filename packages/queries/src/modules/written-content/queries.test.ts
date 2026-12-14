import { UserId } from '@inzpro/domain/modules/identity/user'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { withHttpServer } from '@inzpro/testing/http'
import { SecureRandom } from 'effect/crypto'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { withQueryClient } from '~queries/test/query-client.js'

import { writtenContentKeys } from './keys.js'
import { listWrittenWorkItemsQueryOptions } from './queries.js'

test('invalidating a question refreshes its reads and leaves other questions', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/written-questions/:questionId/work-items',
        HttpServerResponse.jsonUnsafe({
          data: [],
          meta: { total: 0, page: 1, limit: 20, offset: 0 },
        }),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const userId = UserId.make(SecureRandom.uuidV7Unsafe())

        const workItems = () =>
          listWrittenWorkItemsQueryOptions(httpClient, userId, {
            params: { questionId: WrittenQuestionId.make(SecureRandom.uuidV7Unsafe()) },
            query: {},
          })

        const edited = workItems()
        const other = workItems()

        await client.query(edited)
        await client.query(other)
        await client.invalidateQueries({
          queryKey: writtenContentKeys.question(userId, edited.queryKey[4]),
        })

        expect(client.getQueryState(edited.queryKey)?.isInvalidated).toBe(true)
        expect(client.getQueryState(other.queryKey)?.isInvalidated).toBe(false)
      }),
  ))
