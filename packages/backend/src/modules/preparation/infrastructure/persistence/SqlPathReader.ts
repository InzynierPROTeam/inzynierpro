import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { PathReader } from '../../application/ports/PathReader.js'
import type { UserExamGoal, UserQualificationPath } from '../../domain/LearnerPath.js'
import { type AssignmentRow, type GoalRow, makePathReadStatements } from './PathReadStatements.js'

const goalFromRow = (row: typeof GoalRow.Type): UserExamGoal => ({
  version: row.version,
  examSessionId: row.examSessionId,
  sessionName: row.sessionName,
  sessionIsConfirmed: row.sessionIsConfirmed,
  accessScopeAtChange: row.accessScopeAtChange,
  writtenAt: row.writtenAt,
  oralPlanningAt: row.oralPlanningAt,
  oralExamDate: Option.fromNullishOr(row.oralExamDate),
})

const districtChamberFromRow = (row: typeof AssignmentRow.Type) =>
  row.districtChamberId === null ||
  row.districtChamberCode === null ||
  row.districtChamberName === null ||
  row.districtChamberShortName === null
    ? Option.none()
    : Option.some({
        id: row.districtChamberId,
        code: row.districtChamberCode,
        name: row.districtChamberName,
        shortName: row.districtChamberShortName,
      })

const pathFromRow = (row: typeof AssignmentRow.Type): UserQualificationPath => ({
  id: row.id,
  name: row.name,
  specialization: {
    id: row.specializationId,
    name: row.specializationName,
    code: row.specializationCode,
    description: Option.fromNullishOr(row.specializationDescription),
  },
  qualificationKind: {
    id: row.qualificationKindId,
    name: row.qualificationKindName,
    code: row.qualificationKindCode,
  },
  qualificationScope: {
    id: row.qualificationScopeId,
    name: row.qualificationScopeName,
    code: row.qualificationScopeCode,
  },
  accessScope: row.accessScope,
  version: row.pathVersion,
  archived: row.archivedAt !== null,
  generalChamberId: row.generalChamberId,
  districtChamber: districtChamberFromRow(row),
  goal: goalFromRow(row),
})

export const layer = Layer.effect(
  PathReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makePathReadStatements(sql)
    const wrap = InfrastructureError.wrap('PathReader')

    return PathReader.of({
      find: Effect.fn('Preparation.SqlPathReader.find')(function* (userId, pathId) {
        const found = yield* statements.findPath({ userId, pathId })

        return Option.map(found, pathFromRow)
      }, wrap),
      page: Effect.fn('Preparation.SqlPathReader.page')(function* (userId, request) {
        const page = yield* statements.paginatePaths({ userId }, request)

        return mapCursorPage(page, pathFromRow)
      }, wrap),
      active: Effect.fn('Preparation.SqlPathReader.active')(function* (userId) {
        const rows = yield* statements.findActivePaths(userId)

        return rows.map(pathFromRow)
      }, wrap),
      count: Effect.fn('Preparation.SqlPathReader.count')(function* (userId) {
        const { assignmentCount } = yield* statements.countAssignments(userId)

        return assignmentCount
      }, wrap),
      sessionLearners: Effect.fn('Preparation.SqlPathReader.sessionLearners')(
        (sessionId, after, limit) => statements.findSessionLearners({ sessionId, after, limit }),
        wrap,
      ),
      activeLearners: Effect.fn('Preparation.SqlPathReader.activeLearners')(
        (pathId, after, limit) => statements.findActiveLearners({ pathId, after, limit }),
        wrap,
      ),
      findGoal: Effect.fn('Preparation.SqlPathReader.findGoal')(function* (
        userId,
        pathId,
        version,
      ) {
        const found = yield* statements.findGoal({ userId, pathId, version })

        return Option.map(found, goalFromRow)
      }, wrap),
      goalHistory: Effect.fn('Preparation.SqlPathReader.goalHistory')(function* (
        userId,
        pathId,
        request,
      ) {
        const page = yield* statements.paginateGoals({ userId, pathId }, request)

        return mapCursorPage(page, goalFromRow)
      }, wrap),
    })
  }),
)
