import { GuidelinesChanged } from '@inzpro/api-contracts/modules/editorial-guidelines/errors'
import { NewGuidelinesVersionPayload } from '@inzpro/api-contracts/modules/editorial-guidelines/requests'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'
import {
  listGuidelinesVersions,
  saveEditorialGuidelines,
} from '~api-client/modules/editorial-guidelines.js'

const path = '/api/v1/admin/editorial-guidelines/general'

test('the history of the guidelines is listed with its total', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        path,
        HttpServerResponse.jsonUnsafe({
          data: [
            {
              number: 1,
              changeNote: 'Pierwsza',
              authorName: null,
              createdAt: '2026-05-04T10:00:00.000Z',
            },
          ],
          meta: { total: 1, page: 1, limit: 20, offset: 0 },
        }),
      ),
    ],
    async ({ httpClient }) => {
      const page = await runApi(
        listGuidelinesVersions({ params: { kind: 'general' }, query: {} }),
        httpClient,
      )

      expect(page.data.map(version => version.number)).toEqual([1])
    },
  ))

test('saving over a replaced version fails with its error', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'POST',
        path,
        Effect.succeed(
          HttpServerResponse.jsonUnsafe(
            Schema.encodeSync(GuidelinesChanged)(new GuidelinesChanged()),
            { status: 409 },
          ),
        ),
      ),
    ],
    async ({ httpClient }) => {
      const payload = Schema.decodeSync(NewGuidelinesVersionPayload)({
        baseNumber: 1,
        content: { version: 1, doc: { type: 'doc', content: [{ type: 'paragraph' }] } },
        changeNote: 'Zmiana',
      })

      await expect(
        runApi(saveEditorialGuidelines({ params: { kind: 'general' }, payload }), httpClient),
      ).rejects.toBeInstanceOf(GuidelinesChanged)
    },
  ))
