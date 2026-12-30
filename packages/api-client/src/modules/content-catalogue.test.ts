import { CatalogueDocumentParams } from '@inzpro/api-contracts/modules/content-catalogue/requests'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'

import { searchDocumentUnits } from './content-catalogue.js'

const { documentId } = Schema.decodeSync(CatalogueDocumentParams)({
  documentId: '20000000-0000-7000-8000-000000000001',
})

test('sends a Polish unit address within the chosen document', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        `/api/v1/admin/content/documents/${documentId}/search`,
        Effect.gen(function* () {
          const req = yield* HttpServerRequest.HttpServerRequest
          expect(new URL(req.url, 'http://localhost').searchParams.get('search')).toBe('§ 12')

          return HttpServerResponse.jsonUnsafe({
            data: [],
            meta: { page: 1, limit: 20, total: 0, offset: 0 },
          })
        }),
      ),
    ],
    async ({ httpClient }) => {
      const result = await runApi(
        searchDocumentUnits({ params: { documentId }, query: { search: '§ 12' } }),
        httpClient,
      )

      expect(result.data).toEqual([])
    },
  ))
