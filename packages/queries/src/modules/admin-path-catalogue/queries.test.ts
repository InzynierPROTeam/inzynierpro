import { UserId } from '@inzpro/domain/modules/identity/user'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { withQueryClient } from '~queries/test/query-client.js'

import { adminPathCatalogueKeys } from './keys.js'
import { getPathCatalogueQueryOptions } from './queries.js'

const user = UserId.make('10000000-0000-7000-8000-000000000001')

test('is read for one account', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/path-catalogue',
        Effect.succeed(
          HttpServerResponse.jsonUnsafe({
            chambers: [],
            specializations: [],
            kinds: [],
            scopes: [],
            paths: [],
          }),
        ),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        expect((await client.query(getPathCatalogueQueryOptions(httpClient, user))).paths).toEqual(
          [],
        )
        expect(
          client.getQueryCache().findAll({ queryKey: adminPathCatalogueKeys.account(user) }),
        ).toHaveLength(1)
      }),
  ))
