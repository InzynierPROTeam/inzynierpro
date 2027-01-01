import { CategoryReviewParams } from '@inzpro/api-contracts/modules/oral-categories/requests'
import { withHttpServer } from '@inzpro/testing/http'
import { Schema } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'

import { approveCategoryReview } from './candidates.js'
import { listCandidates } from './candidates.js'

test('lists a private page of candidates', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/candidates',
        HttpServerResponse.jsonUnsafe({
          data: [],
          meta: { total: 0, page: 1, limit: 20, offset: 0 },
        }),
      ),
    ],
    async ({ httpClient }) => {
      expect(
        (await runApi(listCandidates({ query: { status: 'new' } }), httpClient)).meta.total,
      ).toBe(0)
    },
  ))

test('approves the reviewed category tree for its source', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'POST',
        '/api/v1/admin/candidates/category-review/81000000-0000-7000-8000-000000000001',
        HttpServerResponse.jsonUnsafe({ categories: {}, subcategories: {} }),
      ),
    ],
    async ({ httpClient }) => {
      const params = Schema.decodeSync(CategoryReviewParams)({
        id: '81000000-0000-7000-8000-000000000001',
      })

      expect(
        await runApi(
          approveCategoryReview({ params, payload: { roots: [], children: [] } }),
          httpClient,
        ),
      ).toEqual({ categories: {}, subcategories: {} })
    },
  ))
