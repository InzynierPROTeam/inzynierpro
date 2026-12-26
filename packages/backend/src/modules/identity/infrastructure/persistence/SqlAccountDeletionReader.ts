import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { AccountDeletionReader } from '../../application/ports/AccountDeletionReader.js'
import { makeAccountDeletionReadStatements } from './AccountDeletionReadStatements.js'

export const layer = Layer.effect(
  AccountDeletionReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeAccountDeletionReadStatements(sql)

    return AccountDeletionReader.of({
      findPending: Effect.fn('Identity.SqlAccountDeletionReader.findPending')(function* (pending) {
        const rows = yield* statements.findPending(pending)

        return rows.map(row => row.id)
      }, InfrastructureError.wrap('AccountDeletionReader')),
    })
  }),
)
