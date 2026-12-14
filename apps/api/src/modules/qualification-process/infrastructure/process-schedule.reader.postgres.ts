import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { toQualificationProcessReadError } from '~api/modules/qualification-process/application/errors.js'
import { ProcessScheduleReader } from '~api/modules/qualification-process/application/process-schedule.reader.js'

import { makeProcessScheduleStatements } from './process-schedule.statements.postgres.js'

export const ProcessScheduleReaderLive = Layer.effect(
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
