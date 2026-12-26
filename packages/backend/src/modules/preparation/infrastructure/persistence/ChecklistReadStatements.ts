import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { UserQualificationChecklistId } from '@inzpro/domain/modules/qualification-process/checklist'
import { Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import { userChecklistMarks, userChecklists } from '~backend/database/tables/preparation.js'
import { examSessions } from '~backend/database/tables/qualifications.js'
import { cursorQuery } from '~backend/runtime/database/CursorPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

import { ChecklistSequence, ChecklistTick } from '../../domain/QualificationChecklist.js'

const checklists = userChecklists.as('c')

const sessions = examSessions.as('e')

const checklistHeader = Table.select(
  userChecklists.pick('id', 'sequence', 'examSessionId', 'createdAt'),
)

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

const UserPath = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

export const makeChecklistReadStatements = (sql: SqlClient.SqlClient) => ({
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
})
