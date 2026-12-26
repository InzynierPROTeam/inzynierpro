import { CataloguePathParams } from '@inzpro/api-contracts/modules/path-catalogue/requests'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'

import { setPathPublication } from './admin-path-catalogue.js'

const { pathId } = Schema.decodeSync(CataloguePathParams)({
  pathId: '10000000-0000-7000-8000-000000000001',
})

test('sends the publication of a path', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'PUT',
        '/api/v1/admin/path-catalogue/paths/:pathId/publication',
        Effect.gen(function* () {
          const req = yield* HttpServerRequest.HttpServerRequest

          expect(yield* Effect.orDie(req.json)).toEqual({ published: false })

          return HttpServerResponse.empty()
        }),
      ),
    ],
    async ({ httpClient }) => {
      await runApi(
        setPathPublication({ params: { pathId }, payload: { published: false } }),
        httpClient,
      )
    },
  ))
