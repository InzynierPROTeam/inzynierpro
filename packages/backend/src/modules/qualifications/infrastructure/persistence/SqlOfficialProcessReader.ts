import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { OfficialProcessReader } from '../../application/ports/OfficialProcessReader.js'
import { makeOfficialProcessStatements } from './OfficialProcessStatements.js'

const wrap = InfrastructureError.wrap('OfficialProcessReader')

export const layer = Layer.effect(
  OfficialProcessReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeOfficialProcessStatements(sql)

    return OfficialProcessReader.of({
      schedule: Effect.fn('Qualifications.SqlOfficialProcessReader.schedule')(function* (
        generalChamberId,
        examSessionId,
        districtChamberId,
      ) {
        return yield* Effect.all(
          {
            stages: statements.findStages(generalChamberId),
            dates: statements.findStageDates({
              generalChamberId,
              examSessionId,
              districtChamberId,
            }),
            removedDistrictDates: statements.findRemovedDistrictDates({
              generalChamberId,
              examSessionId,
              districtChamberId,
            }),
          },
          { concurrency: 'unbounded' },
        )
      }, wrap),
      checklistItems: Effect.fn('Qualifications.SqlOfficialProcessReader.checklistItems')(
        generalChamberId => statements.findChecklistItems(generalChamberId),
        wrap,
      ),
      carryingOverItemIds: Effect.fn('Qualifications.SqlOfficialProcessReader.carryingOverItemIds')(
        function* (generalChamberId) {
          const rows = yield* statements.findCarryingOverItems(generalChamberId)

          return rows.map(row => row.id)
        },
        wrap,
      ),
    })
  }),
)
