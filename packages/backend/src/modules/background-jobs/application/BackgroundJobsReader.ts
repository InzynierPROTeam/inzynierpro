import { Context, type Effect } from 'effect'
import type {
  FailedJob,
  JobBacklog,
} from '~backend/modules/background-jobs/domain/JobBacklogModel.js'

import type { BackgroundJobsReadError } from './Errors.js'

export class BackgroundJobsReader extends Context.Service<
  BackgroundJobsReader,
  {
    readonly isPending: (job: {
      readonly queue: string
      readonly id: string
    }) => Effect.Effect<boolean, BackgroundJobsReadError>
    readonly backlog: Effect.Effect<ReadonlyArray<JobBacklog>, BackgroundJobsReadError>
    readonly failedJobs: Effect.Effect<ReadonlyArray<FailedJob>, BackgroundJobsReadError>
  }
>()('api/modules/background-jobs/BackgroundJobsReader') {}
