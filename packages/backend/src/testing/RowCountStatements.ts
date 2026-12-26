import { Effect, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'

export const rowCountStatements = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  return {
    countRowsOfTables: SqlSchema.findAll({
      Request: Schema.Void,
      Result: Schema.Struct({ name: Schema.String, rows: Schema.Int }),
      execute: () => sql`
        SELECT tablename AS name,
          (xpath('/row/count/text()', query_to_xml(format('SELECT count(*) FROM %I', tablename), false, true, '')))[1]::text::int AS rows
        FROM pg_tables
        WHERE schemaname = 'public'
        ORDER BY tablename
      `,
    }),
  }
})
