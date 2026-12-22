import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ProfileReader } from '../application/ProfileReader.js'
import { makeProfileStatements } from './ProfileStatements.js'

export const layer = Layer.effect(
  ProfileReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeProfileStatements(sql)

    return ProfileReader.of({
      profile: Effect.fn('ProfileReader.profile')(function* (userId) {
        return yield* statements.findProfile(userId)
      }, InfrastructureError.wrap('ProfileReader')),
    })
  }),
)
