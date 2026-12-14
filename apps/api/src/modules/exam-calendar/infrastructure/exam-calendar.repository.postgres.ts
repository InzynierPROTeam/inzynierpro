import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { toExamCalendarWriteError } from '~api/modules/exam-calendar/application/errors.js'
import { ExamCalendarRepository } from '~api/modules/exam-calendar/application/exam-calendar.repository.js'

import { makeExamSessionStatements } from './exam-calendar.statements.postgres.js'

export const ExamCalendarRepositoryLive = Layer.effect(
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
