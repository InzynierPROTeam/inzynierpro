import { Effect, Layer, Option, Redacted } from 'effect'
import { Digest } from 'effect/crypto'
import { Base64Url } from 'effect/encoding'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { AccessTokenReader } from '../../application/ports/AccessTokenReader.js'
import { makeAccessTokenReadStatements } from './AccessTokenReadStatements.js'

export const layer = Layer.effect(
  AccessTokenReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const digest = yield* Digest.Digest
    const statements = makeAccessTokenReadStatements(sql)

    return AccessTokenReader.of({
      findByToken: Effect.fn('Identity.SqlAccessTokenReader.findByToken')(function* (token) {
        const hash = yield* digest
          .digest(Digest.sha256, new TextEncoder().encode(Redacted.value(token)))
          .pipe(
            Effect.mapError(
              cause => new InfrastructureError({ service: 'AccessTokenReader', cause }),
            ),
          )

        const found = yield* statements.findByHash(Base64Url.encode(hash))

        return Option.map(found, ({ revokedAt, deletionRequestedAt, ...stored }) => ({
          ...stored,
          revoked: Option.isSome(revokedAt),
          accountPendingDeletion: Option.isSome(deletionRequestedAt),
        }))
      }, InfrastructureError.wrap('AccessTokenReader')),
    })
  }),
)
