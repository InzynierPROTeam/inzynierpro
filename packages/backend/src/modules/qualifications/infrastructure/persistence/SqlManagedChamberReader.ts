import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ManagedChamberReader } from '../../application/ports/ManagedChamberReader.js'
import { makeManagedChamberStatements } from './ManagedChamberStatements.js'

const wrap = InfrastructureError.wrap('ManagedChamberReader')

export const layer = Layer.effect(
  ManagedChamberReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeManagedChamberStatements(sql)
    const generalChambers = statements.generalChambers()
    const districtChambers = statements.districtChambers()
    const sessions = statements.sessions()

    return ManagedChamberReader.of({
      generalChambers: generalChambers.pipe(
        wrap,
        Effect.withSpan('Qualifications.SqlManagedChamberReader.generalChambers'),
      ),
      districtChambers: districtChambers.pipe(
        wrap,
        Effect.withSpan('Qualifications.SqlManagedChamberReader.districtChambers'),
      ),
      sessions: sessions.pipe(
        wrap,
        Effect.withSpan('Qualifications.SqlManagedChamberReader.sessions'),
      ),
    })
  }),
)
