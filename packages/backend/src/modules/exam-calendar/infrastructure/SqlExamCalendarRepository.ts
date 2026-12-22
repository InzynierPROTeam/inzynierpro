import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { toExamCalendarWriteError } from '~backend/modules/exam-calendar/application/Errors.js'
import { ExamCalendarRepository } from '~backend/modules/exam-calendar/application/ExamCalendarRepository.js'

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
      }, toExamCalendarWriteError),
      closeSelection: Effect.fn('ExamCalendarRepository.closeSelection')(function* (id, at) {
        yield* statements.closeSelection({ id, selectionClosesAt: at })
      }, toExamCalendarWriteError),
      lock: Effect.fn('ExamCalendarRepository.lock')(function* (id) {
        yield* statements.lock(id)
      }, toExamCalendarWriteError),
      lockDistrictChamber: Effect.fn('ExamCalendarRepository.lockDistrictChamber')(function* (id) {
        yield* statements.lockDistrictChamber(id)
      }, toExamCalendarWriteError),
    })
  }),
)
