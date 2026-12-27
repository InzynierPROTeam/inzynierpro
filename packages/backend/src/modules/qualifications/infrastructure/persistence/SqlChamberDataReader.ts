import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ChamberDataReader } from '../../application/ports/ChamberDataReader.js'
import { makeChamberDataStatements } from './ChamberDataStatements.js'

export const layer = Layer.effect(
  ChamberDataReader,
  Effect.gen(function* () {
    const statements = makeChamberDataStatements(yield* SqlClient.SqlClient)

    return ChamberDataReader.of({
      facts: Effect.fn('Qualifications.SqlChamberDataReader.facts')(function* (now) {
        const contacts = yield* statements.findContactChecks()

        const sessions = yield* statements.findUpcomingSessions(dateTimeUtcToUtcIsoDateTime(now))

        return { contacts, sessions }
      }, InfrastructureError.wrap('ChamberDataReader')),
    })
  }),
)
