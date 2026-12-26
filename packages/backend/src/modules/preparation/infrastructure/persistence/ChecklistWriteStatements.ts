import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import { userChecklistMarks, userChecklists } from '~backend/database/tables/preparation.js'
import * as Table from '~backend/runtime/database/Table.js'

const insertedChecklist = Table.select(userChecklists.pick('id'))

const UserPath = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

export const makeChecklistWriteStatements = (sql: SqlClient.SqlClient) => ({
  addChecklist: SqlSchema.findOne({
    Request: userChecklists.insertSchema(
      'userId',
      'qualificationPathId',
      'sequence',
      'examSessionId',
      'createdAt',
    ),
    Result: insertedChecklist.Result,
    execute: values => sql`
      INSERT INTO ${userChecklists} ${sql.insert(values)}
      RETURNING ${insertedChecklist.columns}
    `,
  }),
  addMarks: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      userChecklistMarks.insertSchema(
        'checklistId',
        'userId',
        'qualificationPathId',
        'itemId',
        'isTicked',
        'changedAt',
      ),
    ),
    execute: values => sql`INSERT INTO ${userChecklistMarks} ${sql.insert(values)}`,
  }),
  deleteMarks: SqlSchema.void({
    Request: UserPath,
    execute: ({ userId, pathId }) => sql`
      DELETE FROM ${userChecklistMarks}
      WHERE ${userChecklistMarks.userId} = ${userId}
        AND ${userChecklistMarks.qualificationPathId} = ${pathId}
    `,
  }),
  deleteChecklists: SqlSchema.void({
    Request: UserPath,
    execute: ({ userId, pathId }) => sql`
      DELETE FROM ${userChecklists}
      WHERE ${userChecklists.userId} = ${userId}
        AND ${userChecklists.qualificationPathId} = ${pathId}
    `,
  }),
})
