import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ConnectedAppReader } from '../../application/ports/ConnectedAppReader.js'
import { makeConnectedAppReadStatements } from './ConnectedAppReadStatements.js'

export const layer = Layer.effect(
  ConnectedAppReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeConnectedAppReadStatements(sql)

    return ConnectedAppReader.of({
      findPage: Effect.fn('Identity.SqlConnectedAppReader.findPage')(function* (userId, page) {
        return yield* statements.paginate(userId, page)
      }, InfrastructureError.wrap('ConnectedAppReader')),
    })
  }),
)
