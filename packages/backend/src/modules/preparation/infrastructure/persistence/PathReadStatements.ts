import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import {
  DistrictChamberCode,
  DistrictChamberId,
} from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { maxUserQualificationPaths } from '@inzpro/domain/modules/preparation/config'
import { ExamAccessScope } from '@inzpro/domain/modules/preparation/exam-access'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { UserQualificationPathVersion } from '@inzpro/domain/modules/preparation/user-qualification-path'
import {
  QualificationKindCode,
  QualificationKindId,
} from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  QualificationScopeCode,
  QualificationScopeId,
} from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import {
  SpecializationCode,
  SpecializationId,
} from '@inzpro/domain/modules/qualification-paths/specialization'
import { Option, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import { userExamGoals, userQualificationPaths } from '~backend/database/tables/preparation.js'
import {
  districtChambers,
  examSessions,
  qualificationKinds,
  qualificationPaths,
  qualificationScopes,
  specializations,
} from '~backend/database/tables/qualifications.js'
import { cursorQuery } from '~backend/runtime/database/CursorPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

export const GoalRow = Schema.Struct({
  version: UserExamGoalVersion,
  examSessionId: ExamSessionId,
  sessionName: Schema.String,
  sessionIsConfirmed: Schema.Boolean,
  writtenAt: DateTimeUtc,
  oralPlanningAt: DateTimeUtc,
  oralExamDate: Schema.NullOr(DateTimeUtc),
  accessScopeAtChange: ExamAccessScope,
})

export const AssignmentRow = Schema.Struct({
  ...GoalRow.fields,
  accessScope: ExamAccessScope,
  id: QualificationPathId,
  name: Schema.NonEmptyString,
  specializationId: SpecializationId,
  specializationCode: SpecializationCode,
  specializationName: Schema.NonEmptyString,
  specializationDescription: Schema.NullOr(Schema.NonEmptyString),
  qualificationKindId: QualificationKindId,
  qualificationKindCode: QualificationKindCode,
  qualificationKindName: Schema.NonEmptyString,
  qualificationScopeId: QualificationScopeId,
  qualificationScopeCode: QualificationScopeCode,
  qualificationScopeName: Schema.NonEmptyString,
  pathVersion: UserQualificationPathVersion,
  archivedAt: Schema.NullOr(DateTimeUtc),
  generalChamberId: GeneralChamberId,
  districtChamberId: Schema.NullOr(DistrictChamberId),
  districtChamberCode: Schema.NullOr(DistrictChamberCode),
  districtChamberName: Schema.NullOr(Schema.NonEmptyString),
  districtChamberShortName: Schema.NullOr(Schema.NonEmptyString),
})

const AssignmentPageRow = Schema.Struct({ ...AssignmentRow.fields, updatedAt: DateTimeUtc })

const assigned = userQualificationPaths.as('up')

const paths = qualificationPaths.as('p')

const specialized = specializations.as('s')

const kinds = qualificationKinds.as('k')

const scopes = qualificationScopes.as('q')

const goals = userExamGoals.as('g')

const laterGoals = userExamGoals.as('h')

const sessions = examSessions.as('e')

const chambers = districtChambers.as('d')

const assignment = Table.select({
  ...paths.pick('id', 'name'),
  specializationId: specialized.id,
  specializationName: specialized.name,
  specializationCode: specialized.code,
  specializationDescription: specialized.description,
  qualificationKindId: kinds.id,
  qualificationKindName: kinds.name,
  qualificationKindCode: kinds.code,
  qualificationScopeId: scopes.id,
  qualificationScopeName: scopes.name,
  qualificationScopeCode: scopes.code,
  ...assigned.pick('accessScope'),
  pathVersion: assigned.version,
  ...assigned.pick('archivedAt'),
  ...specialized.pick('generalChamberId'),
  districtChamberId: chambers.id,
  districtChamberCode: chambers.code,
  districtChamberName: chambers.name,
  districtChamberShortName: chambers.shortName,
  ...goals.pick('version', 'examSessionId', 'accessScopeAtChange'),
  sessionName: sessions.name,
  sessionIsConfirmed: sessions.isConfirmed,
  ...sessions.pick('writtenAt', 'oralPlanningAt'),
  ...goals.pick('oralExamDate'),
})

const assignmentUpdate = Table.select(assigned.pick('updatedAt'))

const pastGoal = Table.select({
  ...goals.pick('version', 'examSessionId', 'accessScopeAtChange'),
  sessionName: sessions.name,
  sessionIsConfirmed: sessions.isConfirmed,
  ...sessions.pick('writtenAt', 'oralPlanningAt'),
  ...goals.pick('oralExamDate'),
})

const pathLearner = Table.select(userQualificationPaths.pick('userId', 'accessScope'))

const sessionLearner = Table.select({
  ...assigned.pick('userId'),
  qualificationPathId: assigned.qualificationPathId,
})

const UserPath = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

const assignmentTotal = Table.select({
  assignmentCount: Table.expression(Schema.Int)`COUNT(*)::integer`,
})

export const makePathReadStatements = (sql: SqlClient.SqlClient) => {
  const assignmentTables = sql`
    FROM ${assigned}
    JOIN ${paths} ON ${paths.id} = ${assigned.qualificationPathId}
    JOIN ${specialized} ON ${specialized.id} = ${paths.specializationId}
    JOIN ${kinds} ON ${kinds.id} = ${paths.qualificationKindId}
    JOIN ${scopes} ON ${scopes.id} = ${paths.qualificationScopeId}
    JOIN ${goals} ON ${goals.userId} = ${assigned.userId}
      AND ${goals.qualificationPathId} = ${paths.id}
    JOIN ${sessions} ON ${sessions.id} = ${goals.examSessionId}
    LEFT JOIN ${chambers} ON ${chambers.id} = ${assigned.districtChamberId}
  `

  const latestGoal = sql`
    ${goals.version} = (
      SELECT max(${laterGoals.version})
      FROM ${laterGoals}
      WHERE ${laterGoals.userId} = ${assigned.userId}
        AND ${laterGoals.qualificationPathId} = ${paths.id}
    )
  `

  return {
    paginatePaths: cursorQuery(sql, {
      Request: Schema.Struct({ userId: UserId }),
      Result: AssignmentPageRow,
      key: Schema.Struct({ updatedAt: DateTimeUtc, id: QualificationPathId }),
      order: [
        ['updatedAt', assigned.updatedAt, 'desc'],
        ['id', paths.id, 'asc'],
      ],
      rows: ({ userId }, window) => sql`
        SELECT ${assignment.columns}, ${assignmentUpdate.columns}
        ${assignmentTables}
        WHERE ${assigned.userId} = ${userId}
          AND ${latestGoal}
          AND ${window.after}
        ORDER BY ${window.orderBy}
        LIMIT ${window.limit}
      `,
    }),
    paginateGoals: cursorQuery(sql, {
      Request: UserPath,
      Result: GoalRow,
      key: Schema.Struct({ version: UserExamGoalVersion }),
      order: [['version', goals.version, 'desc']],
      rows: ({ userId, pathId }, window) => sql`
        SELECT ${pastGoal.columns}
        FROM ${goals}
        JOIN ${sessions} ON ${sessions.id} = ${goals.examSessionId}
        WHERE ${goals.userId} = ${userId}
          AND ${goals.qualificationPathId} = ${pathId}
          AND ${window.after}
        ORDER BY ${window.orderBy}
        LIMIT ${window.limit}
      `,
    }),
    findGoal: SqlSchema.findOneOption({
      Request: Schema.Struct({ ...UserPath.fields, version: UserExamGoalVersion }),
      Result: GoalRow,
      execute: ({ userId, pathId, version }) => sql`
        SELECT ${pastGoal.columns}
        FROM ${goals}
        JOIN ${sessions} ON ${sessions.id} = ${goals.examSessionId}
        WHERE ${goals.userId} = ${userId}
          AND ${goals.qualificationPathId} = ${pathId}
          AND ${goals.version} = ${version}
        LIMIT 1
      `,
    }),
    countAssignments: SqlSchema.findOne({
      Request: UserId,
      Result: assignmentTotal.Result,
      execute: userId => sql`
        SELECT ${assignmentTotal.columns}
        FROM ${userQualificationPaths}
        WHERE ${userQualificationPaths.userId} = ${userId}
      `,
    }),
    findActivePaths: SqlSchema.findAll({
      Request: UserId,
      Result: AssignmentRow,
      execute: userId => sql`
        SELECT ${assignment.columns}
        ${assignmentTables}
        WHERE ${assigned.userId} = ${userId}
          AND ${assigned.archivedAt} IS NULL
          AND ${latestGoal}
        ORDER BY ${assigned.updatedAt} DESC, ${paths.id}
        LIMIT ${maxUserQualificationPaths}
      `,
    }),
    findPath: SqlSchema.findOneOption({
      Request: UserPath,
      Result: AssignmentRow,
      execute: ({ userId, pathId }) => sql`
        SELECT ${assignment.columns}
        ${assignmentTables}
        WHERE ${assigned.userId} = ${userId}
          AND ${paths.id} = ${pathId}
          AND ${latestGoal}
        LIMIT 1
      `,
    }),
    findSessionLearners: SqlSchema.findAll({
      Request: Schema.Struct({
        sessionId: ExamSessionId,
        after: Schema.Option(UserId),
        limit: Schema.Int,
      }),
      Result: sessionLearner.Result,
      execute: ({ sessionId, after, limit }) => sql`
        SELECT DISTINCT ON (${assigned.userId}) ${sessionLearner.columns}
        FROM ${assigned}
        JOIN ${goals} ON ${goals.userId} = ${assigned.userId}
          AND ${goals.qualificationPathId} = ${assigned.qualificationPathId}
        WHERE ${goals.examSessionId} = ${sessionId}
          AND ${assigned.archivedAt} IS NULL
          AND ${goals.version} = (
            SELECT max(${laterGoals.version})
            FROM ${laterGoals}
            WHERE ${laterGoals.userId} = ${assigned.userId}
              AND ${laterGoals.qualificationPathId} = ${assigned.qualificationPathId}
          )
          ${Option.match(after, {
            onNone: () => sql``,
            onSome: userId => sql`AND ${assigned.userId} > ${userId}`,
          })}
        ORDER BY ${assigned.userId}, ${assigned.qualificationPathId}
        LIMIT ${limit}
      `,
    }),
    findActiveLearners: SqlSchema.findAll({
      Request: Schema.Struct({
        pathId: QualificationPathId,
        after: Schema.Option(UserId),
        limit: Schema.Int,
      }),
      Result: pathLearner.Result,
      execute: ({ pathId, after, limit }) => sql`
        SELECT ${pathLearner.columns}
        FROM ${userQualificationPaths}
        WHERE ${userQualificationPaths.qualificationPathId} = ${pathId}
          AND ${userQualificationPaths.archivedAt} IS NULL
          ${Option.match(after, {
            onNone: () => sql``,
            onSome: userId => sql`AND ${userQualificationPaths.userId} > ${userId}`,
          })}
        ORDER BY ${userQualificationPaths.userId}
        LIMIT ${limit}
      `,
    }),
  }
}
