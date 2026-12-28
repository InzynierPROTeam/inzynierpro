import { expect } from '@effect/vitest'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import { PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import { Effect, Layer } from 'effect'
import { Digest } from 'effect/crypto'
import { connectMcpClient } from '~backend/testing/McpClients.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { anonymousClient, signedInVisitor } from '~backend/testing/TestVisitor.js'

integration('the connected apps endpoints', shared => {
  shared.layer(onTestDatabase(Layer.fresh(Digest.layerWebCrypto)))(it => {
    it.effect('answer nobody who is signed out', () =>
      Effect.gen(function* () {
        const client = yield* anonymousClient

        expect(yield* Effect.flip(client.ConnectedApps.ListConnectedApps({ query: {} }))).toEqual(
          new Unauthenticated(),
        )
      }),
    )

    it.effect('page through the apps of the caller, newest first', () =>
      Effect.gen(function* () {
        const visitor = yield* signedInVisitor

        yield* connectMcpClient(visitor, 'Older')
        yield* connectMcpClient(visitor, 'Newer')

        const second = yield* visitor.client.ConnectedApps.ListConnectedApps({
          query: { page: PageNumber.make(2), limit: PageLimit.make(1) },
        })

        expect(second.data.map(app => app.name)).toEqual(['Older'])
        expect(second.meta.total).toBe(2)
      }),
    )
  })
})
