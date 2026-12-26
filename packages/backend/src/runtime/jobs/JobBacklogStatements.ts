import { Duration, Effect, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'

import { jobLockExpiration, jobQueueTable } from './JobQueue.js'

const BacklogRow = Schema.Struct({
  queueName: Schema.String,
  ready: Schema.Int,
  scheduled: Schema.Int,
  running: Schema.Int,
  completed: Schema.Int,
  failed: Schema.Int,
  oldestReadySeconds: Schema.NullOr(Schema.Finite),
  lastSettledSeconds: Schema.NullOr(Schema.Finite),
})

const FailedJobRow = Schema.Struct({
  queueName: Schema.String,
  id: Schema.String,
  attempts: Schema.Int,
  lastFailure: Schema.String,
})

const failureWindow = Duration.hours(1)
const listedFailures = 20
const reportedFailures = 100

const makeStatements = (sql: SqlClient.SqlClient) => {
  // EXTERNAL: Effect stores queue timestamps without time zones in the database session's local time.
  const jobs = sql(jobQueueTable)

  const lockExpiresAt = sql`LOCALTIMESTAMP - make_interval(secs => ${Duration.toSeconds(jobLockExpiration)})`
  const held = sql`(acquired_by IS NOT NULL AND acquired_at >= ${lockExpiresAt})`

  const idle = sql`(state = 'pending' AND NOT COALESCE(${held}, FALSE))`
  const ready = sql`(${idle} AND visible_at <= LOCALTIMESTAMP)`

  const failedRow = sql`queue_name, id, attempts, SPLIT_PART(COALESCE(last_failure, ''), E'\n', 1) AS last_failure`

  return {
    findPending: SqlSchema.findOneOption({
      Request: Schema.Struct({ queue: Schema.String, id: Schema.String }),
      Result: Schema.Struct({}),
      execute: ({ queue, id }) => sql`
        SELECT 1
        FROM ${jobs}
        WHERE queue_name = ${queue}
          AND id = ${id}
          AND state = 'pending'
        LIMIT 1
      `,
    }),
    findBacklog: SqlSchema.findAll({
      Request: Schema.Void,
      Result: BacklogRow,
      execute: () => sql`
        SELECT queue_name,
          COUNT(*) FILTER (WHERE ${ready})::int AS ready,
          COUNT(*) FILTER (WHERE ${idle} AND visible_at > LOCALTIMESTAMP)::int AS scheduled,
          COUNT(*) FILTER (WHERE state = 'pending' AND ${held})::int AS running,
          COUNT(*) FILTER (WHERE state = 'completed')::int AS completed,
          COUNT(*) FILTER (WHERE state = 'failed')::int AS failed,
          EXTRACT(epoch FROM LOCALTIMESTAMP - MIN(visible_at) FILTER (WHERE ${ready}))::float8 AS oldest_ready_seconds,
          EXTRACT(epoch FROM LOCALTIMESTAMP - MAX(updated_at) FILTER (WHERE attempts > 0))::float8 AS last_settled_seconds
        FROM ${jobs}
        GROUP BY queue_name
        ORDER BY queue_name
      `,
    }),
    findFailedJobs: SqlSchema.findAll({
      Request: Schema.Void,
      Result: FailedJobRow,
      execute: () => sql`
        SELECT ${failedRow}
        FROM ${jobs}
        WHERE state = 'failed'
        ORDER BY updated_at DESC, sequence DESC
        LIMIT ${listedFailures}
      `,
    }),
    findRecentFailures: SqlSchema.findAll({
      Request: Schema.Void,
      Result: FailedJobRow,
      execute: () => sql`
        SELECT ${failedRow}
        FROM ${jobs}
        WHERE state = 'failed'
          AND updated_at >= LOCALTIMESTAMP - make_interval(secs => ${Duration.toSeconds(failureWindow)})
        ORDER BY updated_at DESC, sequence DESC
        LIMIT ${reportedFailures}
      `,
    }),
  }
}

export const jobBacklogStatements = Effect.map(SqlClient.SqlClient, makeStatements)
