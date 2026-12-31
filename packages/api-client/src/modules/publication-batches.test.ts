import { PublicationBatchConflict } from '@inzpro/api-contracts/modules/publication-batches/errors'
import { PublishBatchPayload } from '@inzpro/api-contracts/modules/publication-batches/requests'
import { withHttpServer } from '@inzpro/testing/http'
import { Schema } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'

import { publishBatch } from './publication-batches.js'

test('a stale selection returns the publication conflict', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'POST',
        '/api/v1/admin/publication-batches',
        HttpServerResponse.jsonUnsafe(
          Schema.encodeSync(PublicationBatchConflict)(new PublicationBatchConflict()),
          { status: 409 },
        ),
      ),
    ],
    async ({ httpClient }) => {
      const id = '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a'
      await expect(
        runApi(
          publishBatch({
            payload: Schema.decodeSync(PublishBatchPayload)({
              kind: 'oral',
              groupId: id,
              drafts: [{ questionId: id, revisionId: id, version: 1, changeKind: null }],
            }),
          }),
          httpClient,
        ),
      ).rejects.toBeInstanceOf(PublicationBatchConflict)
    },
  ))
