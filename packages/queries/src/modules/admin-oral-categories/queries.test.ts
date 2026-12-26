import { UserId } from '@inzpro/domain/modules/identity/user'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { withQueryClient } from '~queries/test/query-client.js'

import { adminOralCategoriesKeys } from './keys.js'
import { getManagedOralCategoriesQueryOptions } from './queries.js'

const user = UserId.make('10000000-0000-7000-8000-000000000001')

test('is read for one account', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/oral-categories',
        Effect.succeed(HttpServerResponse.jsonUnsafe({ categories: [], paths: [] })),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        expect(
          (await client.query(getManagedOralCategoriesQueryOptions(httpClient, user))).categories,
        ).toEqual([])
        expect(
          client.getQueryCache().findAll({ queryKey: adminOralCategoriesKeys.account(user) }),
        ).toHaveLength(1)
      }),
  ))
