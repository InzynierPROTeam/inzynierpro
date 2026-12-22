import {
  type ExamAccessScope,
  includesExamPart,
  writtenExamAccess,
} from '@inzpro/domain/modules/preparation/exam-access'
import { warsawStartOfDay } from '@inzpro/utils/date'
import { DateTime, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { ExamCalendarReader } from '~backend/modules/exam-calendar/application/ExamCalendarReader.js'
import type { DistrictChamber } from '~backend/modules/exam-calendar/domain/DistrictChamberModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  type districtChamberPage,
  makeExamCalendarLookups,
  makeExamCalendarStatements,
} from './ExamCalendarStatements.js'

const toDistrictChamber = (row: typeof districtChamberPage.Result.Type): DistrictChamber => ({
  id: row.id,
  code: row.code,
  name: row.name,
  shortName: row.shortName,
})

const selectionFor = Effect.fn('ExamCalendarReader.selectionFor')(function* (
  accessScope: ExamAccessScope,
) {
  const now = yield* DateTime.now

  return {
    includesWrittenExam: includesExamPart(accessScope, writtenExamAccess),
    now,
    today: warsawStartOfDay(now),
  }
})

export const layer = Layer.effect(
  ExamCalendarReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeExamCalendarStatements(sql)
    const lookups = makeExamCalendarLookups(sql)

    return ExamCalendarReader.of({
      sessions: Effect.fn('ExamCalendarReader.sessions')(function* (
        specializationId,
        accessScope,
        req,
      ) {
        const selection = yield* selectionFor(accessScope)

        return yield* statements.paginateSessions({ ...selection, specializationId }, req)
      }, InfrastructureError.wrap('ExamCalendarReader')),
      sessionsForPath: Effect.fn('ExamCalendarReader.sessionsForPath')(function* (
        pathId,
        accessScope,
        req,
      ) {
        const selection = yield* selectionFor(accessScope)

        return yield* statements.paginatePathSessions({ ...selection, pathId }, req)
      }, InfrastructureError.wrap('ExamCalendarReader')),
      isEligible: Effect.fn('ExamCalendarReader.isEligible')(function* (
        pathId,
        sessionId,
        accessScope,
      ) {
        const selection = yield* selectionFor(accessScope)

        const found = yield* statements.findSelectableSession({
          ...selection,
          pathId,
          sessionId,
        })

        return Option.isSome(found)
      }, InfrastructureError.wrap('ExamCalendarReader')),
      isPublishedPathSession: Effect.fn('ExamCalendarReader.isPublishedPathSession')(function* (
        pathId,
        sessionId,
      ) {
        const found = yield* statements.findPublishedSession({ pathId, sessionId })

        return Option.isSome(found)
      }, InfrastructureError.wrap('ExamCalendarReader')),
      session: Effect.fn('ExamCalendarReader.session')(
        function* (sessionId) {
          return yield* lookups.session(sessionId)
        },
        Effect.catchNoSuchElement,
        InfrastructureError.wrap('ExamCalendarReader'),
      ),
      districtChamber: Effect.fn('ExamCalendarReader.districtChamber')(
        function* (districtChamberId) {
          return yield* lookups.districtChamber(districtChamberId)
        },
        Effect.catchNoSuchElement,
        InfrastructureError.wrap('ExamCalendarReader'),
      ),
      districtChambers: Effect.fn('ExamCalendarReader.districtChambers')(function* (
        generalChamberId,
        req,
      ) {
        const page = yield* statements.paginateDistrictChambers({ generalChamberId }, req)

        return mapCursorPage(page, toDistrictChamber)
      }, InfrastructureError.wrap('ExamCalendarReader')),
      isDistrictChamberEligible: Effect.fn('ExamCalendarReader.isDistrictChamberEligible')(
        function* (pathId, districtChamberId) {
          const found = yield* statements.findPathDistrictChamber({ pathId, districtChamberId })

          return Option.isSome(found)
        },
        InfrastructureError.wrap('ExamCalendarReader'),
      ),
    })
  }),
)
