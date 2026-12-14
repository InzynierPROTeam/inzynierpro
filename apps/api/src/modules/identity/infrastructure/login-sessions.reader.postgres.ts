import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'

import { toLoginSessionsReadError } from '../application/errors.js'
import { LoginSessionsReader } from '../application/login-sessions.reader.js'
import { makeLoginSessionStatements } from './login-sessions.statements.postgres.js'

export const LoginSessionsReaderLive = Layer.effect(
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
