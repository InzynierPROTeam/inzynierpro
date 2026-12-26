import { Effect } from 'effect'
import { SqlClient, type Statement } from 'effect/sql'

export const tableStatements = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  return {
    select: (columns: Statement.Fragment, table: Statement.Fragment) =>
      sql`SELECT ${columns} FROM ${table}`,
    upsert: (table: Statement.Fragment, names: Statement.Fragment, assigned: Statement.Fragment) =>
      sql`INSERT INTO ${table} (${names}) ON CONFLICT DO UPDATE SET ${assigned}`,
  }
})
