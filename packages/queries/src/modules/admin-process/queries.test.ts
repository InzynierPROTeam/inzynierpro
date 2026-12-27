import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { withQueryClient } from '~queries/test/query-client.js'

import { adminProcessKeys } from './keys.js'
import { getChamberProcessQueryOptions } from './queries.js'

const user = UserId.make('10000000-0000-7000-8000-000000000001')
const generalChamberId = GeneralChamberId.make('50000000-0000-7000-8000-000000000001')

test('reads the process of one chamber for one account', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        `/api/v1/admin/chambers/process/${generalChamberId}`,
        Effect.succeed(
          HttpServerResponse.jsonUnsafe({ stages: [], dates: [], checklistItems: [] }),
        ),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const req = { params: { generalChamberId } }

        expect(
          (await client.query(getChamberProcessQueryOptions(httpClient, user, req))).stages,
        ).toEqual([])
        expect(
          client.getQueryCache().findAll({ queryKey: adminProcessKeys.account(user) }),
        ).toHaveLength(1)
      }),
  ))
