import { CompatibilityFlagNotFound } from '@inzpro/api-contracts/modules/content-proposals/errors'
import { ContentProposalParams } from '@inzpro/api-contracts/modules/content-proposals/requests'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'
import {
  clearCompatibilityFlag,
  getContentProposal,
  getEditorialQueues,
} from '~api-client/modules/content-proposals.js'

const params = Schema.decodeSync(ContentProposalParams)({
  revisionId: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a',
})

const path = '/api/v1/admin/content-proposals/0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a'

test('a draft no AI client proposed has no proposal', () =>
  withHttpServer(
    [HttpRouter.route('GET', path, HttpServerResponse.jsonUnsafe(null))],
    async ({ httpClient }) => {
      await expect(runApi(getContentProposal({ params }), httpClient)).resolves.toBeNull()
    },
  ))

test('clearing a flag that is gone fails with its error', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'POST',
        '/api/v1/admin/content-proposals/0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a/compatibility',
        Effect.succeed(
          HttpServerResponse.jsonUnsafe(
            Schema.encodeSync(CompatibilityFlagNotFound)(new CompatibilityFlagNotFound()),
            { status: 409 },
          ),
        ),
      ),
    ],
    async ({ httpClient }) => {
      await expect(runApi(clearCompatibilityFlag({ params }), httpClient)).rejects.toBeInstanceOf(
        CompatibilityFlagNotFound,
      )
    },
  ))

test('loads scoped editorial progress', () =>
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
    async ({ httpClient }) => {
      await expect(
        runApi(
          getEditorialQueues({ payload: { kind: 'oral', requiresExperience: false } }),
          httpClient,
        ),
      ).resolves.toMatchObject({ editing: 2, needsReview: 1 })
    },
  ))
