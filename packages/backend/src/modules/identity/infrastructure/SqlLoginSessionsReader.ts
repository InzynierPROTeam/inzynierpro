import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'

import { toLoginSessionsReadError } from '../application/Errors.js'
import { LoginSessionsReader } from '../application/LoginSessionsReader.js'
import { makeLoginSessionStatements } from './LoginSessionsStatements.js'

export const layer = Layer.effect(
  LoginSessionsReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeLoginSessionStatements(sql)

    return LoginSessionsReader.of({
      sessions: Effect.fn('LoginSessionsReader.sessions')(function* (userId, page) {
        return yield* statements.paginate({ userId }, page)
      }, toLoginSessionsReadError),
    })
  }),
)
