import { Effect, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'

export const overlapStatements = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  return {
    findBackend: SqlSchema.findOne({
      Request: Schema.Void,
      Result: Schema.Struct({ pid: Schema.Int }),
      execute: () => sql`SELECT pg_backend_pid() AS pid`,
    }),
    findBlocked: SqlSchema.findOne({
      Request: Schema.Int,
      Result: Schema.Struct({ blocked: Schema.Boolean }),
      execute: holder => sql`
        SELECT EXISTS (
          SELECT 1
          FROM pg_stat_activity
          WHERE ${holder} = ANY(pg_blocking_pids(pid))
        ) AS blocked
      `,
    }),
  }
})
