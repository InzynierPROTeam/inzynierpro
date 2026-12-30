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
        '/api/v1/admin/editorial-guidelines/general',
        HttpServerResponse.jsonUnsafe(emptyPage),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const own = guidelinesVersionsQueryOptions(httpClient, userId, {
          params: { kind: 'general' },
          query: {},
        })

        const other = guidelinesVersionsQueryOptions(httpClient, otherUserId, {
          params: { kind: 'general' },
          query: {},
        })

        const images = guidelinesVersionsQueryOptions(httpClient, userId, {
          params: { kind: 'images' },
          query: {},
        })

        await client.query(own)
        expect(client.getQueryData(images.queryKey)).toBeUndefined()
        await client.query(other)

        await client.invalidateQueries({ queryKey: editorialGuidelinesKeys.account(userId) })

        expect(client.getQueryState(own.queryKey)?.isInvalidated).toBe(true)
        expect(client.getQueryState(other.queryKey)?.isInvalidated).toBe(false)
      }),
  ))
