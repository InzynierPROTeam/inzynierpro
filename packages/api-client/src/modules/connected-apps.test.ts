import { ConnectedAppNotFound } from '@inzpro/api-contracts/modules/connected-apps/errors'
import { ConnectedAppParams } from '@inzpro/api-contracts/modules/connected-apps/requests'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'
import { disconnectApp, listConnectedApps } from '~api-client/modules/connected-apps.js'

const { clientId } = Schema.decodeSync(ConnectedAppParams)({ clientId: 'client' })

test('the connected apps are listed with their total', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/identity/connected-apps',
        HttpServerResponse.jsonUnsafe({
          data: [{ clientId, name: 'Claude', connectedAt: '2026-05-04T10:00:00.000Z' }],
          meta: { total: 1, page: 1, limit: 20, offset: 0 },
        }),
      ),
    ],
    async ({ httpClient }) => {
      const page = await runApi(listConnectedApps({ query: {} }), httpClient)

      expect(page.data.map(app => app.name)).toEqual(['Claude'])
      expect(page.meta.total).toBe(1)
    },
  ))

test('disconnecting an application that is not connected fails with its error', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'DELETE',
        `/api/v1/identity/connected-apps/${clientId}`,
        Effect.succeed(
          HttpServerResponse.jsonUnsafe(
            Schema.encodeSync(ConnectedAppNotFound)(new ConnectedAppNotFound()),
            { status: 404 },
          ),
        ),
      ),
    ],
    async ({ httpClient }) => {
      await expect(
        runApi(disconnectApp({ params: { clientId } }), httpClient),
      ).rejects.toBeInstanceOf(ConnectedAppNotFound)
    },
  ))
