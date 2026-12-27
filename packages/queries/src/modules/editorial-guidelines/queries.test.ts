import { UserId } from '@inzpro/domain/modules/identity/user'
import { withHttpServer } from '@inzpro/testing/http'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { editorialGuidelinesKeys } from '~queries/modules/editorial-guidelines/keys.js'
import { guidelinesVersionsQueryOptions } from '~queries/modules/editorial-guidelines/queries.js'
import { withQueryClient } from '~queries/test/query-client.js'

const userId = UserId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a')
const otherUserId = UserId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6b')

const emptyPage = { data: [], meta: { total: 0, page: 1, limit: 20, offset: 0 } }

test('the guidelines refresh through the group of the account that read them', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/editorial-guidelines',
        HttpServerResponse.jsonUnsafe(emptyPage),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const own = guidelinesVersionsQueryOptions(httpClient, userId, { query: {} })
        const other = guidelinesVersionsQueryOptions(httpClient, otherUserId, { query: {} })

        await client.query(own)
        await client.query(other)

        await client.invalidateQueries({ queryKey: editorialGuidelinesKeys.account(userId) })

        expect(client.getQueryState(own.queryKey)?.isInvalidated).toBe(true)
        expect(client.getQueryState(other.queryKey)?.isInvalidated).toBe(false)
      }),
  ))
