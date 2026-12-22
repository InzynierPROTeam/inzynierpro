import { Duration, Option } from 'effect'

export type JobBacklog = {
  readonly queue: string
  readonly waiting: number
  readonly running: number
  readonly completed: number
  readonly failed: number
  readonly oldestWaitingAge: Option.Option<Duration.Duration>
}

export type FailedJob = {
  readonly queue: string
  readonly id: string
  readonly attempts: number
  readonly lastFailure: string
}

export const jobBacklogAnnotations = (backlog: JobBacklog) => ({
  'app.job.queue': backlog.queue,
  'app.jobs.waiting': backlog.waiting,
  'app.jobs.running': backlog.running,
  'app.jobs.completed': backlog.completed,
  'app.jobs.failed': backlog.failed,
  'app.jobs.oldest_waiting_seconds': backlog.oldestWaitingAge.pipe(
    Option.map(age => Math.round(Duration.toSeconds(age))),
    Option.getOrNull,
  ),
})

export const failedJobAnnotations = (job: FailedJob) => ({
  'app.job.queue': job.queue,
  'app.job.id': job.id,
  'app.job.attempt': job.attempts,
  'app.job.last_failure': job.lastFailure,
})
