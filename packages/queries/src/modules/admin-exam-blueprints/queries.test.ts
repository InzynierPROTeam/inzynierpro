import { BlueprintPathParams } from '@inzpro/api-contracts/modules/exam-blueprints/requests'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { withQueryClient } from '~queries/test/query-client.js'

import { adminExamBlueprintsKeys } from './keys.js'
import {
  getExamBlueprintPathPreviewQueryOptions,
  getManagedExamBlueprintsQueryOptions,
} from './queries.js'

const user = UserId.make('10000000-0000-7000-8000-000000000001')

const params = Schema.decodeSync(BlueprintPathParams)({
  blueprintId: '20000000-0000-7000-8000-000000000001',
  pathId: '30000000-0000-7000-8000-000000000001',
})

test('are read for one account', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/mock-exam-blueprints',
        Effect.succeed(
          HttpServerResponse.jsonUnsafe({
            data: [],
            meta: { total: 0, page: 1, limit: 25, offset: 0 },
          }),
        ),
      ),
      HttpRouter.route(
        'GET',
        '/api/v1/admin/mock-exam-blueprints/:blueprintId/paths/:pathId/preview',
        Effect.succeed(HttpServerResponse.jsonUnsafe({ violation: null, sections: [] })),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const managed = await client.query(
          getManagedExamBlueprintsQueryOptions(httpClient, user, { query: {} }),
        )

        const preview = await client.query(
          getExamBlueprintPathPreviewQueryOptions(httpClient, user, { params }),
        )

        expect(managed.data).toEqual([])
        expect(preview.violation).toBeNull()
        expect(
          client.getQueryCache().findAll({ queryKey: adminExamBlueprintsKeys.account(user) }),
        ).toHaveLength(2)
      }),
  ))
