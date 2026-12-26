import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { maxUserQualificationPaths } from '@inzpro/domain/modules/preparation/config'
import { ExamAccessScope } from '@inzpro/domain/modules/preparation/exam-access'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { SqlClient, SqlSchema, type Statement } from 'effect/sql'
import { userExamGoals, userQualificationPaths } from '~backend/database/tables/preparation.js'
import * as Table from '~backend/runtime/database/Table.js'

const advancedVersion = Table.select(userQualificationPaths.pick('version'))

const assignedPath = Table.select(userQualificationPaths.pick('qualificationPathId'))

const UserPath = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

export const makePathWriteStatements = (sql: SqlClient.SqlClient) => {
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
        'accessScopeAtChange',
        'oralExamDate',
      ),
      execute: values => sql`INSERT INTO ${userExamGoals} ${sql.insert(values)}`,
    }),
    archive: SqlSchema.void({
      Request: Schema.Struct({ ...UserPath.fields, archivedAt: DateTimeUtc }),
      execute: ({ archivedAt, ...userPath }) => sql`
        UPDATE ${userQualificationPaths}
        SET ${Table.names(userQualificationPaths.archivedAt)} = ${archivedAt},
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
