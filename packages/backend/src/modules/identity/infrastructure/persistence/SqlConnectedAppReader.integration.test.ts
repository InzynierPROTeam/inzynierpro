import { expect } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { Digest } from 'effect/crypto'
import { connectMcpClient } from '~backend/testing/McpClients.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { ConnectedAppReader } from '../../application/ports/ConnectedAppReader.js'
import * as Identity from '../../layers.js'

integration('SqlConnectedAppReader', shared => {
  shared.layer(onTestDatabase(Layer.merge(Identity.adapters, Digest.layerWebCrypto)))(it => {
    it.effect('lists only what the account itself connected', () =>
      Effect.gen(function* () {
        const connectedAppReader = yield* ConnectedAppReader
        const owner = yield* signedInVisitor
        const stranger = yield* signedInVisitor
        const own = yield* connectMcpClient(owner, 'Own')

        yield* connectMcpClient(stranger, 'Foreign')

        const page = yield* connectedAppReader.findPage(owner.userId, {})

        expect(page.data.map(app => app.clientId)).toEqual([own.clientId])
      }),
    )
  })
})
