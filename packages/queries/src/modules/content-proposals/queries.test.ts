import { Uuid } from '@inzpro/domain/common/id'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { withHttpServer } from '@inzpro/testing/http'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { contentProposalsKeys } from '~queries/modules/content-proposals/keys.js'
import { contentProposalQueryOptions } from '~queries/modules/content-proposals/queries.js'
import { withQueryClient } from '~queries/test/query-client.js'

const userId = UserId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a')
const revisionId = Uuid.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6c')

test('a proposal refreshes through the group of the account that read it', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/content-proposals/0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6c',
        HttpServerResponse.jsonUnsafe(null),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const own = contentProposalQueryOptions(httpClient, userId, { params: { revisionId } })

        await client.query(own)
        await client.invalidateQueries({ queryKey: contentProposalsKeys.account(userId) })

        expect(client.getQueryState(own.queryKey)?.isInvalidated).toBe(true)
      }),
  ))
