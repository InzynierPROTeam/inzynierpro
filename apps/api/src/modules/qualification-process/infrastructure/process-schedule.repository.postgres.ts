import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { toQualificationProcessWriteError } from '~api/modules/qualification-process/application/errors.js'
import { ProcessScheduleRepository } from '~api/modules/qualification-process/application/process-schedule.repository.js'

import { makeProcessScheduleStatements } from './process-schedule.statements.postgres.js'

export const ProcessScheduleRepositoryLive = Layer.effect(
  ProcessScheduleRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeProcessScheduleStatements(sql)

    return ProcessScheduleRepository.of({
      createStage: Effect.fn('ProcessScheduleRepository.createStage')(function* (stage) {
        const { id } = yield* statements.addStage(stage)

        return id
      }, toQualificationProcessWriteError),
      createStageDate: Effect.fn('ProcessScheduleRepository.createStageDate')(function* (date) {
        const { id } = yield* statements.addStageDate(date)

        return id
      }, toQualificationProcessWriteError),
    })
  }),
)
