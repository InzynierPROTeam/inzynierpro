import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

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
      }, InfrastructureError.wrap('LoginSessionsReader')),
    })
  }),
)
