import { Duration, Option } from 'effect'

export type JobBacklog = {
  readonly queue: string
  readonly ready: number
  readonly scheduled: number
  readonly running: number
  readonly completed: number
  readonly failed: number
  readonly oldestReadyAge: Option.Option<Duration.Duration>
  readonly lastSettledAge: Option.Option<Duration.Duration>
}

const takeDeadline = Duration.minutes(1)

const isOverdue = (age: Duration.Duration) => Duration.isGreaterThan(age, takeDeadline)

export const isAwaitingWorker = ({ running, oldestReadyAge, lastSettledAge }: JobBacklog) =>
  running === 0 &&
  Option.exists(oldestReadyAge, isOverdue) &&
  Option.match(lastSettledAge, { onNone: () => true, onSome: isOverdue })

const wholeSeconds = (age: Option.Option<Duration.Duration>) =>
  age.pipe(
    Option.map(found => Math.round(Duration.toSeconds(found))),
    Option.getOrNull,
  )

export type FailedJob = {
  readonly queue: string
  readonly id: string
  readonly attempts: number
  readonly lastFailure: string
}

export const jobBacklogAnnotations = (backlog: JobBacklog) => ({
  'app.job.queue': backlog.queue,
  'app.jobs.ready': backlog.ready,
  'app.jobs.scheduled': backlog.scheduled,
  'app.jobs.running': backlog.running,
  'app.jobs.completed': backlog.completed,
  'app.jobs.failed': backlog.failed,
  'app.jobs.oldest_ready_seconds': wholeSeconds(backlog.oldestReadyAge),
})

export const failedJobAnnotations = (job: FailedJob) => ({
  'app.job.queue': job.queue,
  'app.job.id': job.id,
  'app.job.attempt': job.attempts,
  'app.job.last_failure': job.lastFailure,
})
