import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'

import { toProfileReadError } from '../application/errors.js'
import { ProfileReader } from '../application/profile.reader.js'
import { makeProfileStatements } from './profile.statements.postgres.js'

export const ProfileReaderLive = Layer.effect(
  ProfileReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeProfileStatements(sql)

    return ProfileReader.of({
      profile: Effect.fn('ProfileReader.profile')(function* (userId) {
        return yield* statements.findProfile(userId)
      }, toProfileReadError),
    })
  }),
)
