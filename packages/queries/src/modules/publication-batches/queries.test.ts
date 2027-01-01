import { PageNumber } from '@inzpro/domain/common/pagination'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { withHttpServer } from '@inzpro/testing/http'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { publicationBatchKeys } from '~queries/modules/publication-batches/keys.js'
import { publicationBatchesQueryOptions } from '~queries/modules/publication-batches/queries.js'
import { withQueryClient } from '~queries/test/query-client.js'

const userId = UserId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a')
const otherUserId = UserId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6b')

const emptyPage = { data: [], meta: { total: 0, page: 1, limit: 20, offset: 0 } }

test('publication batches refresh through the group of the account that read them', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/publication-batches',
        HttpServerResponse.jsonUnsafe(emptyPage),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const own = publicationBatchesQueryOptions(httpClient, userId, {
          query: {},
        })

        const other = publicationBatchesQueryOptions(httpClient, otherUserId, {
          query: {},
        })

        const nextPage = publicationBatchesQueryOptions(httpClient, userId, {
          query: { page: PageNumber.make(2) },
        })

        await client.query(own)
        expect(client.getQueryData(nextPage.queryKey)).toBeUndefined()
        await client.query(other)

        await client.invalidateQueries({ queryKey: publicationBatchKeys.account(userId) })

        expect(client.getQueryState(own.queryKey)?.isInvalidated).toBe(true)
        expect(client.getQueryState(other.queryKey)?.isInvalidated).toBe(false)
      }),
  ))
