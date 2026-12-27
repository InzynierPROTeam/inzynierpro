import { ManagedCategoryParams } from '@inzpro/api-contracts/modules/oral-categories/requests'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'

import { editOralCategory } from './admin-oral-categories.js'

const { categoryId } = Schema.decodeSync(ManagedCategoryParams)({
  categoryId: '20000000-0000-7000-8000-000000000001',
})

test('sends the details of a category', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'PUT',
        '/api/v1/admin/oral-categories/:categoryId',
        Effect.gen(function* () {
          const req = yield* HttpServerRequest.HttpServerRequest

          expect(yield* Effect.orDie(req.json)).toEqual({ name: 'Sieci', description: null })

          return HttpServerResponse.empty()
        }),
      ),
    ],
    async ({ httpClient }) => {
      await runApi(
        editOralCategory({ params: { categoryId }, payload: { name: 'Sieci', description: null } }),
        httpClient,
      )
    },
  ))
