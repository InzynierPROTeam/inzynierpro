import { Effect, Schema } from 'effect'
import { SqlClient, SqlSchema, type Statement } from 'effect/sql'

export const overlapStatements = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  return {
    lockTable: (table: Statement.Fragment) => sql`LOCK TABLE ${table} IN ACCESS EXCLUSIVE MODE`,
    lockTableWrites: (table: Statement.Fragment) => sql`LOCK TABLE ${table} IN SHARE MODE`,
    findBackend: SqlSchema.findOne({
      Request: Schema.Void,
      Result: Schema.Struct({ pid: Schema.Int }),
      execute: () => sql`SELECT pg_backend_pid() AS pid`,
    }),
    findBlocked: SqlSchema.findOne({
      Request: Schema.Struct({ holder: Schema.Int, waiters: Schema.Int }),
      Result: Schema.Struct({ blocked: Schema.Boolean }),
      execute: ({ holder, waiters }) => sql`
        SELECT COUNT(*) >= ${waiters} AS blocked
        FROM pg_stat_activity AS waiting
        WHERE ${holder} = ANY(pg_blocking_pids(waiting.pid))
          OR EXISTS (
            SELECT 1
            FROM pg_stat_activity AS ahead
            WHERE ahead.pid = ANY(pg_blocking_pids(waiting.pid))
              AND ${holder} = ANY(pg_blocking_pids(ahead.pid))
          )
      `,
    }),
  }
})
