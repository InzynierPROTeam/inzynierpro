import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { ExamCalendarRepository } from '~backend/modules/exam-calendar/application/ExamCalendarRepository.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeExamSessionStatements } from './ExamCalendarStatements.js'

export const layer = Layer.effect(
  ExamCalendarRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeExamSessionStatements(sql)

    return ExamCalendarRepository.of({
      create: Effect.fn('ExamCalendarRepository.create')(function* (session) {
        const { id } = yield* statements.add({ ...session, published: true })

        return id
      }, InfrastructureError.wrap('ExamCalendarRepository')),
      closeSelection: Effect.fn('ExamCalendarRepository.closeSelection')(function* (id, at) {
        yield* statements.closeSelection({ id, selectionClosesAt: at })
      }, InfrastructureError.wrap('ExamCalendarRepository')),
      lock: Effect.fn('ExamCalendarRepository.lock')(function* (id) {
        yield* statements.lock(id)
      }, InfrastructureError.wrap('ExamCalendarRepository')),
      lockDistrictChamber: Effect.fn('ExamCalendarRepository.lockDistrictChamber')(function* (id) {
        yield* statements.lockDistrictChamber(id)
      }, InfrastructureError.wrap('ExamCalendarRepository')),
    })
  }),
)
