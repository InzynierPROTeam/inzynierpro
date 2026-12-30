import { UserId } from '@inzpro/domain/modules/identity/user'
import { withHttpServer } from '@inzpro/testing/http'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { candidateKeys } from '~queries/modules/candidates/keys.js'
import { listCandidatesQueryOptions } from '~queries/modules/candidates/queries.js'
import { withQueryClient } from '~queries/test/query-client.js'

const userId = UserId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a')
const otherUserId = UserId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6b')

const emptyPage = { data: [], meta: { total: 0, page: 1, limit: 20, offset: 0 } }

test('the candidates refresh through the group of the account that read them', () =>
  withHttpServer(
    [HttpRouter.route('GET', '/api/v1/admin/candidates', HttpServerResponse.jsonUnsafe(emptyPage))],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const own = listCandidatesQueryOptions(httpClient, userId, { query: {} })
        const other = listCandidatesQueryOptions(httpClient, otherUserId, { query: {} })

        await client.query(own)
        await client.query(other)

        await client.invalidateQueries({ queryKey: candidateKeys.account(userId) })

        expect(client.getQueryState(own.queryKey)?.isInvalidated).toBe(true)
        expect(client.getQueryState(other.queryKey)?.isInvalidated).toBe(false)
      }),
  ))
