import { ChamberUpdateOutdated } from '@inzpro/api-contracts/modules/chamber-updates/errors'
import { ChamberUpdateParams } from '@inzpro/api-contracts/modules/chamber-updates/requests'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'
import {
  applyChamberUpdate,
  getChamberUpdateProposal,
} from '~api-client/modules/chamber-updates.js'

const params = Schema.decodeSync(ChamberUpdateParams)({
  itemId: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a',
})

const path = '/api/v1/admin/chamber-updates/0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a'

test('a work item without a proposed update has none', () =>
  withHttpServer(
    [HttpRouter.route('GET', path, HttpServerResponse.jsonUnsafe(null))],
    async ({ httpClient }) => {
      await expect(runApi(getChamberUpdateProposal({ params }), httpClient)).resolves.toBeNull()
    },
  ))

test('applying an update of a changed record fails with its error', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'POST',
        '/api/v1/admin/chamber-updates/0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a/apply',
        Effect.succeed(
          HttpServerResponse.jsonUnsafe(
            Schema.encodeSync(ChamberUpdateOutdated)(new ChamberUpdateOutdated()),
            { status: 409 },
          ),
        ),
      ),
    ],
    async ({ httpClient }) => {
      await expect(runApi(applyChamberUpdate({ params }), httpClient)).rejects.toBeInstanceOf(
        ChamberUpdateOutdated,
      )
    },
  ))
