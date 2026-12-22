import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { UserQualificationChecklistId } from '@inzpro/domain/modules/qualification-process/checklist'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { cursorQuery } from '~backend/database/CursorPagination.js'
import * as Table from '~backend/database/Table.js'
import { examSessions } from '~backend/database/tables/exam-calendar.js'
import {
  checklistItems,
  userChecklistMarks,
  userChecklists,
} from '~backend/database/tables/qualification-process.js'
import {
  ChecklistSequence,
  ChecklistTick,
} from '~backend/modules/qualification-process/domain/ChecklistModel.js'

const checklists = userChecklists.as('c')

const sessions = examSessions.as('e')

const checklistHeader = Table.select(
  userChecklists.pick('id', 'sequence', 'examSessionId', 'createdAt'),
)

const checklistItem = Table.select(checklistItems.pick('id', 'text', 'stageId', 'carriesOver'))

const latestMark = Table.select({
  ...userChecklistMarks.pick('checklistId', 'itemId', 'isTicked'),
  tickedAt: userChecklistMarks.changedAt,
})

export const archivedChecklist = Table.select({
  ...checklists.pick('id', 'sequence', 'examSessionId', 'createdAt'),
  sessionName: sessions.name,
  ...sessions.pick('writtenAt'),
  sessionIsConfirmed: sessions.isConfirmed,
})

const insertedChecklist = Table.select(userChecklists.pick('id'))

const UserPath = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

export const makeQualificationChecklistStatements = (sql: SqlClient.SqlClient) => ({
  findLatestChecklist: SqlSchema.findOneOption({
    Request: UserPath,
    Result: checklistHeader.Result,
    execute: ({ userId, pathId }) => sql`
      SELECT ${checklistHeader.columns}
      FROM ${userChecklists}
      WHERE ${userChecklists.userId} = ${userId}
        AND ${userChecklists.qualificationPathId} = ${pathId}
      ORDER BY ${userChecklists.sequence} DESC
      LIMIT 1
    `,
  }),
  findItems: SqlSchema.findAll({
    Request: GeneralChamberId,
    Result: checklistItem.Result,
    execute: generalChamberId => sql`
      SELECT ${checklistItem.columns}
      FROM ${checklistItems}
      WHERE ${checklistItems.generalChamberId} = ${generalChamberId}
      ORDER BY ${checklistItems.sortOrder}, ${checklistItems.id}
    `,
  }),
  findTicks: SqlSchema.findAll({
    Request: Schema.Array(UserQualificationChecklistId),
    Result: ChecklistTick,
    execute: checklistIds => sql`
      SELECT checklist_id, item_id, ticked_at
      FROM (
        SELECT DISTINCT ON (${userChecklistMarks.checklistId}, ${userChecklistMarks.itemId}) ${latestMark.columns}
        FROM ${userChecklistMarks}
        WHERE ${userChecklistMarks.checklistId} IN ${sql.in(checklistIds)}
        ORDER BY ${userChecklistMarks.checklistId}, ${userChecklistMarks.itemId}, ${userChecklistMarks.id} DESC
      ) latest
      WHERE is_ticked
    `,
  }),
  paginateArchived: cursorQuery(sql, {
    Request: Schema.Struct({
      ...UserPath.fields,
      currentId: Schema.OptionFromNullOr(UserQualificationChecklistId),
    }),
    Result: archivedChecklist.Result,
    key: Schema.Struct({ sequence: ChecklistSequence }),
    order: [['sequence', checklists.sequence, 'desc']],
    rows: ({ userId, pathId, currentId }, window) => sql`
      SELECT ${archivedChecklist.columns}
      FROM ${checklists}
      JOIN ${sessions} ON ${sessions.id} = ${checklists.examSessionId}
      WHERE ${checklists.userId} = ${userId}
        AND ${checklists.qualificationPathId} = ${pathId}
        AND ${checklists.id} IS DISTINCT FROM ${currentId}::uuid
        AND ${window.after}
      ORDER BY ${window.orderBy}
      LIMIT ${window.limit}
    `,
  }),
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
  addMark: SqlSchema.void({
    Request: userChecklistMarks.insertSchema(
      'checklistId',
      'userId',
      'qualificationPathId',
      'itemId',
      'isTicked',
      'changedAt',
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
