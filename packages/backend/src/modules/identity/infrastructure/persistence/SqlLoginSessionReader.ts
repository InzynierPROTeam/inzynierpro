import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { LoginSessionReader } from '../../application/ports/LoginSessionReader.js'
import { makeLoginSessionReadStatements } from './LoginSessionReadStatements.js'

export const layer = Layer.effect(
  LoginSessionReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeLoginSessionReadStatements(sql)

    return LoginSessionReader.of({
      sessions: Effect.fn('Identity.SqlLoginSessionReader.sessions')(function* (userId, page) {
        return yield* statements.paginateSessions({ userId }, page)
      }, InfrastructureError.wrap('LoginSessionReader')),
    })
  }),
)
