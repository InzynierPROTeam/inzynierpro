import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { toQualificationProcessReadError } from '~backend/modules/qualification-process/application/Errors.js'
import { ProcessScheduleReader } from '~backend/modules/qualification-process/application/ProcessScheduleReader.js'

import { makeProcessScheduleStatements } from './ProcessScheduleStatements.js'

export const layer = Layer.effect(
  ProcessScheduleReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeProcessScheduleStatements(sql)

    return ProcessScheduleReader.of({
      schedule: Effect.fn('ProcessScheduleReader.schedule')(function* (
        generalChamberId,
        examSessionId,
        districtChamberId,
      ) {
        const stages = yield* statements.findStages(generalChamberId)

        const dates = yield* statements.findStageDates({
          generalChamberId,
          examSessionId,
          districtChamberId,
        })

        return { stages, dates }
      }, toQualificationProcessReadError),
    })
  }),
)
