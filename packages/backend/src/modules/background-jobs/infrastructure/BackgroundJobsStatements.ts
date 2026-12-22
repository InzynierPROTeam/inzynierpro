import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { jobQueueTable } from '~backend/runtime/jobs/JobQueue.js'

const BacklogRow = Schema.Struct({
  queueName: Schema.String,
  waiting: Schema.Int,
  running: Schema.Int,
  completed: Schema.Int,
  failed: Schema.Int,
  oldestWaitingSeconds: Schema.NullOr(Schema.Finite),
})

const FailedJobRow = Schema.Struct({
  queueName: Schema.String,
  id: Schema.String,
  attempts: Schema.Int,
  lastFailure: Schema.String,
})

export const makeBackgroundJobsStatements = (sql: SqlClient.SqlClient) => {
  // EXTERNAL: Effect stores queue timestamps without time zones in the database session's local time.
  const jobs = sql(jobQueueTable)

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
          COUNT(*) FILTER (WHERE state = 'pending' AND acquired_by IS NULL)::int AS waiting,
          COUNT(*) FILTER (WHERE state = 'pending' AND acquired_by IS NOT NULL)::int AS running,
          COUNT(*) FILTER (WHERE state = 'completed')::int AS completed,
          COUNT(*) FILTER (WHERE state = 'failed')::int AS failed,
          EXTRACT(epoch FROM LOCALTIMESTAMP - MIN(visible_at) FILTER (WHERE state = 'pending' AND acquired_by IS NULL AND visible_at <= LOCALTIMESTAMP))::float8 AS oldest_waiting_seconds
        FROM ${jobs}
        GROUP BY queue_name
        ORDER BY queue_name
      `,
    }),
    findFailedJobs: SqlSchema.findAll({
      Request: Schema.Void,
      Result: FailedJobRow,
      execute: () => sql`
        SELECT queue_name, id, attempts, SPLIT_PART(COALESCE(last_failure, ''), E'\n', 1) AS last_failure
        FROM ${jobs}
        WHERE state = 'failed'
        ORDER BY updated_at DESC, sequence DESC
        LIMIT 20
      `,
    }),
  }
}
