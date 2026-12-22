import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { ProcessScheduleRepository } from '~backend/modules/qualification-process/application/ProcessScheduleRepository.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeProcessScheduleStatements } from './ProcessScheduleStatements.js'

export const layer = Layer.effect(
  ProcessScheduleRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeProcessScheduleStatements(sql)

    return ProcessScheduleRepository.of({
      createStage: Effect.fn('ProcessScheduleRepository.createStage')(function* (stage) {
        const { id } = yield* statements.addStage(stage)

        return id
      }, InfrastructureError.wrap('ProcessScheduleRepository')),
      createStageDate: Effect.fn('ProcessScheduleRepository.createStageDate')(function* (date) {
        const { id } = yield* statements.addStageDate(date)

        return id
      }, InfrastructureError.wrap('ProcessScheduleRepository')),
    })
  }),
)
