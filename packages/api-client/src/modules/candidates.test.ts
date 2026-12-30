import { withHttpServer } from '@inzpro/testing/http'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'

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
