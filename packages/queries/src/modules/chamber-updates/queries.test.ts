import { UserId } from '@inzpro/domain/modules/identity/user'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { withHttpServer } from '@inzpro/testing/http'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { chamberUpdatesKeys } from '~queries/modules/chamber-updates/keys.js'
import { chamberUpdateProposalQueryOptions } from '~queries/modules/chamber-updates/queries.js'
import { withQueryClient } from '~queries/test/query-client.js'

const userId = UserId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a')
const itemId = WorkItemId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6c')

test('a proposed update refreshes through the group of the account that read it', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/chamber-updates/0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6c',
        HttpServerResponse.jsonUnsafe(null),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const own = chamberUpdateProposalQueryOptions(httpClient, userId, { params: { itemId } })

        await client.query(own)
        await client.invalidateQueries({ queryKey: chamberUpdatesKeys.account(userId) })

        expect(client.getQueryState(own.queryKey)?.isInvalidated).toBe(true)
      }),
  ))
