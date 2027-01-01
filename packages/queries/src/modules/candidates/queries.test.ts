import { Uuid } from '@inzpro/domain/common/id'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { withHttpServer } from '@inzpro/testing/http'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { candidateKeys } from '~queries/modules/candidates/keys.js'
import { listCandidatesQueryOptions } from '~queries/modules/candidates/queries.js'
import { withQueryClient } from '~queries/test/query-client.js'

import { getCategoryReviewQueryOptions } from './queries.js'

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

test('keeps the approved external category mappings in the reviewing account cache', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/candidates/category-review/:id',
        HttpServerResponse.jsonUnsafe({
          roots: [],
          children: [],
          mappings: { categories: {}, subcategories: {} },
        }),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const params = { id: Uuid.make('81000000-0000-7000-8000-000000000001') }
        const options = getCategoryReviewQueryOptions(httpClient, userId, { params })
        expect((await client.query(options))?.mappings).toEqual({
          categories: {},
          subcategories: {},
        })
        await client.invalidateQueries({ queryKey: candidateKeys.account(userId) })
        expect(client.getQueryState(options.queryKey)?.isInvalidated).toBe(true)
      }),
  ))
