import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ProfileReader } from '../../application/ports/ProfileReader.js'
import { makeProfileReadStatements } from './ProfileReadStatements.js'

export const layer = Layer.effect(
  ProfileReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeProfileReadStatements(sql)

    return ProfileReader.of({
      findProfile: Effect.fn('Identity.SqlProfileReader.findProfile')(function* (userId) {
        return yield* statements.findProfile(userId)
      }, InfrastructureError.wrap('ProfileReader')),
    })
  }),
)
