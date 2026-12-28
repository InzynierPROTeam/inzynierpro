import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { editorialGuidelineVersions } from '~backend/database/tables/editorial-work.js'
import * as Table from '~backend/runtime/database/Table.js'

const latest = Table.select({ number: editorialGuidelineVersions.number })
const added = Table.select({ id: editorialGuidelineVersions.id })

export const makeGuidelinesWriteStatements = (sql: SqlClient.SqlClient) => ({
  findLatestNumber: SqlSchema.findOneOption({
    Request: Schema.Void,
    Result: latest.Result,
    execute: () => sql`
      SELECT ${latest.columns} FROM ${editorialGuidelineVersions}
      ORDER BY ${editorialGuidelineVersions.number} DESC
      LIMIT 1
    `,
  }),
  insert: SqlSchema.findOne({
    Request: editorialGuidelineVersions.insertSchema('number', 'content', 'changeNote', 'authorId'),
    Result: added.Result,
    execute: row => sql`
      INSERT INTO ${editorialGuidelineVersions} ${sql.insert(row)}
      RETURNING ${added.columns}
    `,
  }),
})
