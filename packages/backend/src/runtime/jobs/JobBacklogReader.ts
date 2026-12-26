import { Context, Duration, Effect, Layer, Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { FailedJob, JobBacklog } from './JobBacklogModel.js'
import { jobBacklogStatements } from './JobBacklogStatements.js'

const age = (seconds: number | null) =>
  Option.fromNullOr(seconds).pipe(Option.map(Duration.seconds))

export class JobBacklogReader extends Context.Service<
  JobBacklogReader,
  {
    readonly isPending: (job: {
      readonly queue: string
      readonly id: string
    }) => Effect.Effect<boolean, InfrastructureError>
    readonly backlog: Effect.Effect<ReadonlyArray<JobBacklog>, InfrastructureError>
    readonly failedJobs: Effect.Effect<ReadonlyArray<FailedJob>, InfrastructureError>
    readonly recentFailures: Effect.Effect<ReadonlyArray<FailedJob>, InfrastructureError>
  }
>()('backend/runtime/jobs/JobBacklogReader') {
  static readonly layer = Layer.effect(
    JobBacklogReader,
    Effect.gen(function* () {
      const statements = yield* jobBacklogStatements
      const wrap = InfrastructureError.wrap('JobBacklogReader')

      const failures = (find: typeof statements.findFailedJobs) =>
        find().pipe(
          Effect.map(rows =>
            rows.map(row => ({
              queue: row.queueName,
              id: row.id,
              attempts: row.attempts,
              lastFailure: row.lastFailure,
            })),
          ),
          wrap,
        )

      return JobBacklogReader.of({
        isPending: Effect.fn('Jobs.JobBacklogReader.isPending')(function* (job) {
          return Option.isSome(yield* statements.findPending(job))
        }, wrap),
        backlog: statements.findBacklog().pipe(
          Effect.map(rows =>
            rows.map(row => ({
              queue: row.queueName,
              ready: row.ready,
              scheduled: row.scheduled,
              running: row.running,
              completed: row.completed,
              failed: row.failed,
              oldestReadyAge: age(row.oldestReadySeconds),
              lastSettledAge: age(row.lastSettledSeconds),
            })),
          ),
          wrap,
          Effect.withSpan('Jobs.JobBacklogReader.backlog'),
        ),
        failedJobs: failures(statements.findFailedJobs).pipe(
          Effect.withSpan('Jobs.JobBacklogReader.failedJobs'),
        ),
        recentFailures: failures(statements.findRecentFailures).pipe(
          Effect.withSpan('Jobs.JobBacklogReader.recentFailures'),
        ),
      })
    }),
  )
}
