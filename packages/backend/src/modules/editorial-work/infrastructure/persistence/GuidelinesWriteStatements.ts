import { GuidelinesKind } from '@inzpro/domain/modules/guidelines/guidelines'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { editorialGuidelineVersions } from '~backend/database/tables/editorial-work.js'
import * as Table from '~backend/runtime/database/Table.js'

const latest = Table.select({ number: editorialGuidelineVersions.number })
const added = Table.select({ id: editorialGuidelineVersions.id })

export const makeGuidelinesWriteStatements = (sql: SqlClient.SqlClient) => ({
  findLatestNumber: SqlSchema.findOneOption({
    Request: GuidelinesKind,
    Result: latest.Result,
    execute: kind => sql`
      SELECT ${latest.columns} FROM ${editorialGuidelineVersions}
      WHERE ${editorialGuidelineVersions.kind} = ${kind}
      ORDER BY ${editorialGuidelineVersions.number} DESC
      LIMIT 1
    `,
  }),
  insert: SqlSchema.findOne({
    Request: editorialGuidelineVersions.insertSchema(
      'kind',
      'number',
      'content',
      'changeNote',
      'authorId',
    ),
    Result: added.Result,
    execute: row => sql`
      INSERT INTO ${editorialGuidelineVersions} ${sql.insert(row)}
      RETURNING ${added.columns}
    `,
  }),
})
