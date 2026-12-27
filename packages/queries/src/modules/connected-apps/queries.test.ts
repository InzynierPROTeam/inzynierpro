import { UserId } from '@inzpro/domain/modules/identity/user'
import { withHttpServer } from '@inzpro/testing/http'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { connectedAppKeys } from '~queries/modules/connected-apps/keys.js'
import { connectedAppsQueryOptions } from '~queries/modules/connected-apps/queries.js'
import { withQueryClient } from '~queries/test/query-client.js'

const userId = UserId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a')
const otherUserId = UserId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6b')

const emptyPage = { data: [], meta: { total: 0, page: 1, limit: 20, offset: 0 } }

test('the connected apps refresh through the group of the account that read them', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/identity/connected-apps',
        HttpServerResponse.jsonUnsafe(emptyPage),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const list = connectedAppsQueryOptions(httpClient, userId, { query: {} })
        const otherList = connectedAppsQueryOptions(httpClient, otherUserId, { query: {} })

        await client.query(list)
        await client.query(otherList)

        await client.invalidateQueries({ queryKey: connectedAppKeys.account(userId) })

        expect(client.getQueryState(list.queryKey)?.isInvalidated).toBe(true)
        expect(client.getQueryState(otherList.queryKey)?.isInvalidated).toBe(false)
      }),
  ))
