import { Uuid } from '@inzpro/domain/common/id'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { withHttpServer } from '@inzpro/testing/http'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { contentProposalsKeys } from '~queries/modules/content-proposals/keys.js'
import {
  editorialQueuesQueryOptions,
  contentProposalQueryOptions,
} from '~queries/modules/content-proposals/queries.js'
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

test('keeps queue counts separate by account and filter', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'POST',
        '/api/v1/admin/content-proposals/queues',
        HttpServerResponse.jsonUnsafe({
          editing: 2,
          verification: 1,
          corrections: 0,
          images: 1,
          verified: 1,
          published: 3,
          candidates: 5,
          converted: 2,
          needsReview: 1,
        }),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const own = editorialQueuesQueryOptions(httpClient, userId, {
          payload: { hasAnswer: false },
        })

        await client.query(own)
        expect(client.getQueryData(own.queryKey)).toMatchObject({ editing: 2 })
        expect(
          client.getQueryData(
            editorialQueuesQueryOptions(httpClient, userId, { payload: {} }).queryKey,
          ),
        ).toBeUndefined()
        expect(
          client.getQueryData(
            editorialQueuesQueryOptions(httpClient, UserId.make(revisionId), {
              payload: { hasAnswer: false },
            }).queryKey,
          ),
        ).toBeUndefined()
      }),
  ))
