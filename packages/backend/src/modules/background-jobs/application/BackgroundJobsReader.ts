import { Context, type Effect } from 'effect'
import type {
  FailedJob,
  JobBacklog,
} from '~backend/modules/background-jobs/domain/JobBacklogModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class BackgroundJobsReader extends Context.Service<
  BackgroundJobsReader,
  {
    readonly isPending: (job: {
      readonly queue: string
      readonly id: string
    }) => Effect.Effect<boolean, InfrastructureError>
    readonly backlog: Effect.Effect<ReadonlyArray<JobBacklog>, InfrastructureError>
    readonly failedJobs: Effect.Effect<ReadonlyArray<FailedJob>, InfrastructureError>
  }
>()('api/modules/background-jobs/BackgroundJobsReader') {}
