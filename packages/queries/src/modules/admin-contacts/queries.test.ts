import { Uuid } from '@inzpro/domain/common/id'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { withQueryClient } from '~queries/test/query-client.js'

import { adminContactsKeys } from './keys.js'
import { getChamberContactsQueryOptions } from './queries.js'

const user = UserId.make('10000000-0000-7000-8000-000000000001')
const ownerId = Uuid.make('50000000-0000-7000-8000-000000000001')

test('reads the contacts of one chamber for one account', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        `/api/v1/admin/chambers/contacts/general/${ownerId}`,
        Effect.succeed(HttpServerResponse.jsonUnsafe({ offices: [], websites: [] })),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const req = { params: { ownerKind: 'general' as const, ownerId } }

        expect(
          (await client.query(getChamberContactsQueryOptions(httpClient, user, req))).offices,
        ).toEqual([])
        expect(
          client.getQueryCache().findAll({ queryKey: adminContactsKeys.account(user) }),
        ).toHaveLength(1)
      }),
  ))
