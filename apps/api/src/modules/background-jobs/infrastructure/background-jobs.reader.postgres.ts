import { Duration, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { BackgroundJobsReader } from '~api/modules/background-jobs/application/background-jobs.reader.js'
import { toBackgroundJobsReadError } from '~api/modules/background-jobs/application/errors.js'

import { makeBackgroundJobsStatements } from './background-jobs.statements.postgres.js'

export const layer = Layer.effect(
  BackgroundJobsReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeBackgroundJobsStatements(sql)

    return BackgroundJobsReader.of({
      isPending: Effect.fn('BackgroundJobsReader.isPending')(function* (job) {
        return Option.isSome(yield* statements.findPending(job))
      }, toBackgroundJobsReadError),
      backlog: statements.findBacklog().pipe(
        Effect.map(rows =>
          rows.map(row => ({
            queue: row.queueName,
            waiting: row.waiting,
            running: row.running,
            completed: row.completed,
            failed: row.failed,
            oldestWaitingAge: Option.fromNullOr(row.oldestWaitingSeconds).pipe(
              Option.map(Duration.seconds),
            ),
          })),
        ),
        toBackgroundJobsReadError,
        Effect.withSpan('BackgroundJobsReader.backlog'),
      ),
      failedJobs: statements.findFailedJobs().pipe(
        Effect.map(rows =>
          rows.map(row => ({
            queue: row.queueName,
            id: row.id,
            attempts: row.attempts,
            lastFailure: row.lastFailure,
          })),
        ),
        toBackgroundJobsReadError,
        Effect.withSpan('BackgroundJobsReader.failedJobs'),
      ),
    })
  }),
)
