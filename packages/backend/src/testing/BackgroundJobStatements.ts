import { Duration, Effect, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import { jobQueueTable } from '~backend/runtime/jobs/JobQueue.js'

const Job = Schema.Struct({ queue: Schema.String, id: Schema.String, seconds: Schema.Finite })

export const lastSettledAgo = Effect.fnUntraced(function* (
  job: { readonly queue: string; readonly id: string },
  age: Duration.Duration,
) {
  const sql = yield* SqlClient.SqlClient

  const settle = SqlSchema.void({
    Request: Job,
    execute: ({ queue, id, seconds }) => sql`
      UPDATE ${sql(jobQueueTable)}
      SET updated_at = LOCALTIMESTAMP - make_interval(secs => ${seconds})
      WHERE queue_name = ${queue}
        AND id = ${id}
    `,
  })

  yield* settle({ ...job, seconds: Duration.toSeconds(age) })
})
