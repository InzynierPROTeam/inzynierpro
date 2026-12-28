import { expect } from '@effect/vitest'
import { Effect, Layer, Option, Redacted } from 'effect'
import { Digest } from 'effect/crypto'
import { connectMcpClient } from '~backend/testing/McpClients.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { AccessTokenReader } from '../../application/ports/AccessTokenReader.js'
import * as SqlAccessTokenReader from './SqlAccessTokenReader.js'

integration('SqlAccessTokenReader', shared => {
  shared.layer(
    onTestDatabase(SqlAccessTokenReader.layer.pipe(Layer.provideMerge(Digest.layerWebCrypto))),
  )(it => {
    it.effect('reads the token an authorization stored, by the token alone', () =>
      Effect.gen(function* () {
        const accessTokenReader = yield* AccessTokenReader
        const visitor = yield* signedInVisitor
        const { accessToken } = yield* connectMcpClient(visitor)

        const found = yield* accessTokenReader.findByToken(Redacted.make(accessToken))

        expect(Option.getOrThrow(found)).toMatchObject({
          userId: visitor.userId,
          revoked: false,
          accountPendingDeletion: false,
        })
        expect(yield* accessTokenReader.findByToken(Redacted.make('guess'))).toEqual(Option.none())
      }),
    )
  })
})
