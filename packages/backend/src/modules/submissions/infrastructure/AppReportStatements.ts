import { Uuid } from '@inzpro/domain/common/id'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import { appReports } from '~backend/database/tables/submissions.js'

export const appReportRecord = Table.select(
  appReports.pick('id', 'category', 'text', 'pageUrl', 'status', 'editorReply', 'createdAt'),
)

const insertedReport = Table.select(appReports.pick('id'))

export const makeAppReportStatements = (sql: SqlClient.SqlClient) => ({
  findByIds: SqlSchema.findAll({
    Request: Schema.Array(Uuid),
    Result: appReportRecord.Result,
    execute: ids => sql`
      SELECT ${appReportRecord.columns}
      FROM ${appReports}
      WHERE ${appReports.id} IN ${sql.in(ids)}
    `,
  }),
  add: SqlSchema.findOne({
    Request: appReports.insertSchema(
      'userId',
      'category',
      'text',
      'pageUrl',
      'clientVersion',
      'status',
      'createdAt',
    ),
    Result: insertedReport.Result,
    execute: values => sql`
      INSERT INTO ${appReports} ${sql.insert(values)}
      RETURNING ${insertedReport.columns}
    `,
  }),
})
