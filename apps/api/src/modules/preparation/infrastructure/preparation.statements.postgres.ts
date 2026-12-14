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
import { type SqlClient, SqlSchema, type Statement } from 'effect/sql'
import * as Table from '~api/database/table.js'
import { districtChambers, examSessions } from '~api/database/tables/exam-calendar.js'
import { users } from '~api/database/tables/identity.js'
import { userExamGoals, userQualificationPaths } from '~api/database/tables/preparation.js'
import {
  qualificationKinds,
  qualificationPaths,
  qualificationScopes,
  specializations,
} from '~api/database/tables/qualification-paths.js'
import { cursorQuery } from '~api/lib/cursor-pagination.js'

export const GoalRow = Schema.Struct({
  version: UserExamGoalVersion,
  examSessionId: ExamSessionId,
  sessionName: Schema.String,
  sessionIsConfirmed: Schema.Boolean,
  writtenAt: DateTimeUtc,
  oralPlanningAt: DateTimeUtc,
  oralExamDate: Schema.NullOr(DateTimeUtc),
  accessScope: ExamAccessScope,
})

export const AssignmentRow = Schema.Struct({
  ...GoalRow.fields,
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
  ...goals.pick('version', 'examSessionId'),
  sessionName: sessions.name,
  sessionIsConfirmed: sessions.isConfirmed,
  ...sessions.pick('writtenAt', 'oralPlanningAt'),
  ...goals.pick('oralExamDate'),
})

const assignmentUpdate = Table.select(assigned.pick('updatedAt'))

const pastGoal = Table.select({
  ...goals.pick('version', 'examSessionId', 'accessScope'),
  sessionName: sessions.name,
  sessionIsConfirmed: sessions.isConfirmed,
  ...sessions.pick('writtenAt', 'oralPlanningAt'),
  ...goals.pick('oralExamDate'),
})

const pathLearner = Table.select(userQualificationPaths.pick('userId', 'accessScope'))

const advancedVersion = Table.select(userQualificationPaths.pick('version'))

const assignedPath = Table.select(userQualificationPaths.pick('qualificationPathId'))

const lockedUser = Table.select(users.pick('id'))

const UserPath = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

const assignmentTotal = Table.select({
  assignmentCount: Table.expression(Schema.Int)`COUNT(*)::integer`,
})

export const makePreparationStatements = (sql: SqlClient.SqlClient) => {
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

  const selectAssignment = ({ userId, pathId }: typeof UserPath.Encoded) => sql`
    ${userQualificationPaths.userId} = ${userId}
    AND ${userQualificationPaths.qualificationPathId} = ${pathId}
  `

  const lockAssignment = (lock: Statement.Fragment) =>
    SqlSchema.void({
      Request: UserPath,
      execute: userPath => sql`
        SELECT 1
        FROM ${userQualificationPaths}
        WHERE ${selectAssignment(userPath)}
        LIMIT 1
        ${lock}
      `,
    })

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
    lockUser: SqlSchema.void({
      Request: UserId,
      execute: userId => sql`
        SELECT ${lockedUser.columns}
        FROM ${users}
        WHERE ${users.id} = ${userId}
        LIMIT 1
        FOR UPDATE
      `,
    }),
    lockAssignmentForUpdate: lockAssignment(sql`FOR UPDATE`),
    lockAssignmentForShare: lockAssignment(sql`FOR SHARE`),
    advanceVersion: SqlSchema.findOne({
      Request: UserPath,
      Result: advancedVersion.Result,
      execute: userPath => sql`
        UPDATE ${userQualificationPaths}
        SET ${Table.names(userQualificationPaths.version)} = ${userQualificationPaths.version} + 1
        WHERE ${selectAssignment(userPath)}
        RETURNING ${advancedVersion.columns}
      `,
    }),
    insertAssignment: SqlSchema.void({
      Request: userQualificationPaths.insertSchema('userId', 'qualificationPathId', 'accessScope'),
      execute: values => sql`INSERT INTO ${userQualificationPaths} ${sql.insert(values)}`,
    }),
    appendGoal: SqlSchema.void({
      Request: userExamGoals.insertSchema(
        'userId',
        'qualificationPathId',
        'version',
        'examSessionId',
        'accessScope',
        'oralExamDate',
      ),
      execute: values => sql`INSERT INTO ${userExamGoals} ${sql.insert(values)}`,
    }),
    archive: SqlSchema.void({
      Request: UserPath,
      execute: userPath => sql`
        UPDATE ${userQualificationPaths}
        SET ${Table.names(userQualificationPaths.archivedAt)} = coalesce(${userQualificationPaths.archivedAt}, now()),
          ${Table.names(userQualificationPaths.version)} = ${userQualificationPaths.version} + 1
        WHERE ${selectAssignment(userPath)}
      `,
    }),
    restore: SqlSchema.void({
      Request: UserPath,
      execute: userPath => sql`
        UPDATE ${userQualificationPaths}
        SET ${Table.names(userQualificationPaths.archivedAt)} = NULL,
          ${Table.names(userQualificationPaths.version)} = ${userQualificationPaths.version} + 1
        WHERE ${selectAssignment(userPath)}
      `,
    }),
    setDistrictChamber: SqlSchema.void({
      Request: Schema.Struct({
        ...UserPath.fields,
        ...userQualificationPaths.updateSchema('districtChamberId').fields,
      }),
      execute: ({ districtChamberId, ...userPath }) => sql`
        UPDATE ${userQualificationPaths}
        SET ${Table.names(userQualificationPaths.districtChamberId)} = ${districtChamberId},
          ${Table.names(userQualificationPaths.version)} = ${userQualificationPaths.version} + 1
        WHERE ${selectAssignment(userPath)}
      `,
    }),
    extend: SqlSchema.void({
      Request: Schema.Struct({ ...UserPath.fields, scope: ExamAccessScope }),
      execute: ({ scope, ...userPath }) => sql`
        UPDATE ${userQualificationPaths}
        SET ${Table.names(userQualificationPaths.accessScope)} = ${scope},
          ${Table.names(userQualificationPaths.version)} = ${userQualificationPaths.version} + 1
        WHERE ${selectAssignment(userPath)}
      `,
    }),
    lockAssignedPaths: SqlSchema.findAll({
      Request: UserId,
      Result: assignedPath.Result,
      execute: userId => sql`
        SELECT ${assignedPath.columns}
        FROM ${userQualificationPaths}
        WHERE ${userQualificationPaths.userId} = ${userId}
        ORDER BY ${userQualificationPaths.qualificationPathId}
        LIMIT ${maxUserQualificationPaths}
        FOR UPDATE
      `,
    }),
    deleteGoals: SqlSchema.void({
      Request: UserId,
      execute: userId => sql`
        DELETE FROM ${userExamGoals}
        WHERE ${userExamGoals.userId} = ${userId}
      `,
    }),
    deleteAssignments: SqlSchema.void({
      Request: UserId,
      execute: userId => sql`
        DELETE FROM ${userQualificationPaths}
        WHERE ${userQualificationPaths.userId} = ${userId}
      `,
    }),
  }
}
