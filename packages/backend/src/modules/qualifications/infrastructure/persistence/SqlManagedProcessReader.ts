import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ManagedProcessReader } from '../../application/ports/ManagedProcessReader.js'
import { makeManagedProcessStatements } from './ManagedProcessStatements.js'

export const layer = Layer.effect(
  ManagedProcessReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeManagedProcessStatements(sql)

    return ManagedProcessReader.of({
      process: Effect.fn('Qualifications.SqlManagedProcessReader.process')(
        id =>
          Effect.all(
            {
              stages: statements.findStages(id),
              dates: statements.findDates(id),
              checklistItems: statements.findItems(id),
            },
            { concurrency: 'unbounded' },
          ),
        InfrastructureError.wrap('ManagedProcessReader'),
      ),
    })
  }),
)
