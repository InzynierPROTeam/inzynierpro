import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { PreparationReader } from '~backend/modules/preparation/application/PreparationReader.js'
import type {
  UserExamGoal,
  UserQualificationPath,
} from '~backend/modules/preparation/domain/PreparationModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  type AssignmentRow,
  type GoalRow,
  makePreparationStatements,
} from './PreparationStatements.js'

const goalFromRow = (row: typeof GoalRow.Type): UserExamGoal => ({
  version: row.version,
  examSessionId: row.examSessionId,
  sessionName: row.sessionName,
  sessionIsConfirmed: row.sessionIsConfirmed,
  accessScope: row.accessScope,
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

const assignmentFromRow = (row: typeof AssignmentRow.Type): UserQualificationPath => ({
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
  PreparationReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makePreparationStatements(sql)

    return PreparationReader.of({
      assignmentCount: Effect.fn('PreparationReader.assignmentCount')(function* (userId) {
        const { assignmentCount } = yield* statements.countAssignments(userId)

        return assignmentCount
      }, InfrastructureError.wrap('PreparationReader')),
      paths: Effect.fn('PreparationReader.paths')(function* (userId, req) {
        const page = yield* statements.paginatePaths({ userId }, req)

        return mapCursorPage(page, assignmentFromRow)
      }, InfrastructureError.wrap('PreparationReader')),
      activePaths: Effect.fn('PreparationReader.activePaths')(function* (userId) {
        const rows = yield* statements.findActivePaths(userId)

        return rows.map(assignmentFromRow)
      }, InfrastructureError.wrap('PreparationReader')),
      path: Effect.fn('PreparationReader.path')(function* (userId, pathId) {
        const found = yield* statements.findPath({ userId, pathId })

        return Option.map(found, assignmentFromRow)
      }, InfrastructureError.wrap('PreparationReader')),
      activeLearners: Effect.fn('PreparationReader.activeLearners')(
        (pathId, after, limit) => statements.findActiveLearners({ pathId, after, limit }),
        InfrastructureError.wrap('PreparationReader'),
      ),
      goals: Effect.fn('PreparationReader.goals')(function* (userId, pathId, req) {
        const page = yield* statements.paginateGoals({ userId, pathId }, req)

        return mapCursorPage(page, goalFromRow)
      }, InfrastructureError.wrap('PreparationReader')),
    })
  }),
)
