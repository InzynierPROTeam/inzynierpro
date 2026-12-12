import { UserId } from '@inzpro/domain/modules/identity/user'
import { withHttpServer } from '@inzpro/testing/http'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { staffKeys } from '~queries/modules/staff/keys.js'
import {
  accessHistoryQueryOptions,
  teamMemberQueryOptions,
  teamQueryOptions,
} from '~queries/modules/staff/queries.js'
import { withQueryClient } from '~queries/test/query-client.js'

const userId = UserId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a')
const otherUserId = UserId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6b')

const member = {
  userId: otherUserId,
  name: 'Anna Nowak',
  email: 'anna@example.com',
  image: null,
  role: 'staff',
  permissions: ['team:manage'],
}

const emptyPage = { data: [], meta: { total: 0, page: 1, limit: 20, offset: 0 } }

test('every team query refreshes through the group of the account that read it', () =>
  withHttpServer(
    [
      HttpRouter.route('GET', '/api/v1/admin/team', HttpServerResponse.jsonUnsafe(emptyPage)),
      HttpRouter.route(
        'GET',
        `/api/v1/admin/team/${otherUserId}`,
        HttpServerResponse.jsonUnsafe(member),
      ),
      HttpRouter.route(
        'GET',
        `/api/v1/admin/team/${otherUserId}/access-history`,
        HttpServerResponse.jsonUnsafe(emptyPage),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const params = { userId: otherUserId }
        const list = teamQueryOptions(httpClient, userId, { query: {} })
        const details = teamMemberQueryOptions(httpClient, userId, { params })
        const history = accessHistoryQueryOptions(httpClient, userId, { params, query: {} })
        const otherList = teamQueryOptions(httpClient, otherUserId, { query: {} })

        expect(await client.query(details)).toEqual(member)
        await client.query(list)
        await client.query(history)
        await client.query(otherList)

        await client.invalidateQueries({ queryKey: staffKeys.team(userId) })

        for (const { queryKey } of [list, details, history]) {
          expect(client.getQueryState(queryKey)?.isInvalidated).toBe(true)
        }

        expect(client.getQueryState(otherList.queryKey)?.isInvalidated).toBe(false)
      }),
  ))
