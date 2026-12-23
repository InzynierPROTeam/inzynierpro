import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'

export const makeJobQueueStatements = (sql: SqlClient.SqlClient, table: string) => ({
  findTakenDelay: SqlSchema.findOneOption({
    Request: Schema.Struct({ queue: Schema.String, id: Schema.String }),
    Result: Schema.Struct({ delaySeconds: Schema.Finite }),
    execute: ({ queue, id }) => sql`
      SELECT EXTRACT(epoch FROM acquired_at - visible_at)::float8 AS delay_seconds
      FROM ${sql(table)}
      WHERE queue_name = ${queue}
        AND id = ${id}
        AND state = 'pending'
        AND acquired_at IS NOT NULL
      LIMIT 1
    `,
  }),
})
