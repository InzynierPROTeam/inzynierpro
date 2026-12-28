import { expect } from '@effect/vitest'
import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import { Effect, Layer } from 'effect'
import { Digest } from 'effect/crypto'
import { connectMcpClient, initializeMcp } from '~backend/testing/McpClients.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffModule, staffVisitor } from '~backend/testing/StaffVisitors.js'

import { ConnectedAppRepository } from '../../application/ports/ConnectedAppRepository.js'
import * as Identity from '../../layers.js'

const editor = { role: 'staff', permissions: [] } as const

integration('SqlConnectedAppRepository', shared => {
  shared.layer(
    onTestDatabase(Layer.mergeAll(Identity.adapters, staffModule, Digest.layerWebCrypto)),
  )(it => {
    it.effect('removes one grant of one account and nothing else', () =>
      Effect.gen(function* () {
        const connectedAppRepository = yield* ConnectedAppRepository
        const owner = yield* staffVisitor(editor)
        const stranger = yield* staffVisitor(editor)
        const dropped = yield* connectMcpClient(owner)
        const kept = yield* connectMcpClient(owner)
        const foreign = yield* connectMcpClient(stranger)
        const clientId = OauthClientKey.make(dropped.clientId)

        expect(yield* connectedAppRepository.removeGrant(stranger.userId, clientId)).toBe(false)
        expect(yield* connectedAppRepository.removeGrant(owner.userId, clientId)).toBe(true)

        const statuses = yield* Effect.forEach([dropped, kept, foreign], ({ accessToken }) =>
          Effect.map(initializeMcp(owner.baseUrl, accessToken), response => response.status),
        )

        expect(statuses).toEqual([401, 200, 200])
      }),
    )
  })
})
