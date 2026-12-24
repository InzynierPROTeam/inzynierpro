import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ExamCalendarReader } from '../../application/ports/ExamCalendarReader.js'
import { makeExamCalendarLookups, makeExamCalendarStatements } from './ExamCalendarStatements.js'

const wrap = InfrastructureError.wrap('ExamCalendarReader')

export const layer = Layer.effect(
  ExamCalendarReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeExamCalendarStatements(sql)
    const lookups = makeExamCalendarLookups(sql)

    return ExamCalendarReader.of({
      sessionsForSpecialization: Effect.fn('SqlExamCalendarReader.sessionsForSpecialization')(
        (specializationId, criteria, page) =>
          statements.paginateSessions({ ...criteria, specializationId }, page),
        wrap,
      ),
      sessionsForPath: Effect.fn('SqlExamCalendarReader.sessionsForPath')(
        (pathId, criteria, page) => statements.paginatePathSessions({ ...criteria, pathId }, page),
        wrap,
      ),
      isSelectableSession: Effect.fn('SqlExamCalendarReader.isSelectableSession')(function* (
        pathId,
        sessionId,
        criteria,
      ) {
        const found = yield* statements.findSelectableSession({ ...criteria, pathId, sessionId })

        return Option.isSome(found)
      }, wrap),
      isSessionOnPath: Effect.fn('SqlExamCalendarReader.isSessionOnPath')(function* (
        pathId,
        sessionId,
      ) {
        const found = yield* statements.findPublishedSession({ pathId, sessionId })

        return Option.isSome(found)
      }, wrap),
      isDistrictChamberOnPath: Effect.fn('SqlExamCalendarReader.isDistrictChamberOnPath')(
        function* (pathId, districtChamberId) {
          const found = yield* statements.findPathDistrictChamber({ pathId, districtChamberId })

          return Option.isSome(found)
        },
        wrap,
      ),
      findSession: Effect.fn('SqlExamCalendarReader.findSession')(
        function* (sessionId) {
          return yield* lookups.session(sessionId)
        },
        Effect.catchNoSuchElement,
        wrap,
      ),
      findDistrictChamber: Effect.fn('SqlExamCalendarReader.findDistrictChamber')(
        function* (districtChamberId) {
          return yield* lookups.districtChamber(districtChamberId)
        },
        Effect.catchNoSuchElement,
        wrap,
      ),
      districtChambers: Effect.fn('SqlExamCalendarReader.districtChambers')(function* (
        generalChamberId,
        request,
      ) {
        const page = yield* statements.paginateDistrictChambers({ generalChamberId }, request)

        return mapCursorPage(page, ({ id, code, name, shortName }) => ({
          id,
          code,
          name,
          shortName,
        }))
      }, wrap),
    })
  }),
)
