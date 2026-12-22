import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  appReportSubmission,
  EditorReply,
  questionReportSubmission,
  recalledQuestionSetSubmission,
  SubmissionStatus,
} from '@inzpro/domain/modules/submissions/submission'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import {
  appReports,
  questionReports,
  recalledQuestionSets,
} from '~backend/database/tables/submissions.js'
import { cursorQuery } from '~backend/database/CursorPagination.js'

const SubmissionReferenceRow = Schema.Struct({
  type: Schema.Literals([
    questionReportSubmission,
    recalledQuestionSetSubmission,
    appReportSubmission,
  ]),
  id: Uuid,
  createdAt: DateTimeUtc,
})

export const makeSubmissionPageStatements = (sql: SqlClient.SqlClient) => ({
  paginate: cursorQuery(sql, {
    Request: Schema.Struct({ userId: UserId }),
    Result: SubmissionReferenceRow,
    key: Schema.Struct({ createdAt: DateTimeUtc, id: Uuid }),
    order: [
      ['createdAt', sql`created_at`, 'desc'],
      ['id', sql`id`, 'desc'],
    ],
    rows: ({ userId }, window) => sql`
      SELECT type, id, created_at
      FROM (
        SELECT ${questionReportSubmission}::text AS type, ${questionReports.id}, ${questionReports.createdAt}
        FROM ${questionReports}
        WHERE ${questionReports.userId} = ${userId}
        UNION ALL
        SELECT ${recalledQuestionSetSubmission}::text AS type, ${recalledQuestionSets.id}, ${recalledQuestionSets.createdAt}
        FROM ${recalledQuestionSets}
        WHERE ${recalledQuestionSets.userId} = ${userId}
        UNION ALL
        SELECT ${appReportSubmission}::text AS type, ${appReports.id}, ${appReports.createdAt}
        FROM ${appReports}
        WHERE ${appReports.userId} = ${userId}
      ) submissions
      WHERE ${window.after}
      ORDER BY ${window.orderBy}
      LIMIT ${window.limit}
    `,
  }),
})

export const makeSubmissionStatements = (
  sql: SqlClient.SqlClient,
  table: typeof questionReports | typeof recalledQuestionSets | typeof appReports,
) => {
  const locked = Table.select({ authorId: table.userId, status: table.status })

  return {
    lock: SqlSchema.findOneOption({
      Request: Uuid,
      Result: locked.Result,
      execute: id => sql`
        SELECT ${locked.columns}
        FROM ${table}
        WHERE ${table.id} = ${id}
        LIMIT 1
        FOR UPDATE
      `,
    }),
    changeStatus: SqlSchema.void({
      Request: Schema.Struct({
        id: Uuid,
        status: SubmissionStatus,
        editorReply: Schema.OptionFromNullOr(EditorReply),
      }),
      execute: ({ id, ...changes }) => sql`
        UPDATE ${table}
        SET ${sql.update(changes)}
        WHERE ${table.id} = ${id}
      `,
    }),
    anonymizeAuthor: SqlSchema.void({
      Request: UserId,
      execute: userId => sql`
        UPDATE ${table}
        SET ${Table.names(table.userId)} = NULL
        WHERE ${table.userId} = ${userId}
      `,
    }),
  }
}
