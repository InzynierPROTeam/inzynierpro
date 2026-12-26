import { Duration, Effect, Metric, Option } from 'effect'

import { failedJobAnnotations, type JobBacklog, jobBacklogAnnotations } from './JobBacklogModel.js'
import { JobBacklogReader } from './JobBacklogReader.js'

const backgroundJobs = Metric.gauge('app.background_jobs', {
  description: 'Background jobs of a queue in each state.',
})

const oldestReadyAge = Metric.gauge('app.background_jobs.oldest_ready_age', {
  description: 'Seconds the longest-ready job of a queue has waited for a worker.',
})

const states = ['ready', 'scheduled', 'running', 'completed', 'failed'] as const

type Measurement = Pick<JobBacklog, 'queue' | 'oldestReadyAge' | (typeof states)[number]>

const noJobs = (queue: string): Measurement => ({
  queue,
  ready: 0,
  scheduled: 0,
  running: 0,
  completed: 0,
  failed: 0,
  oldestReadyAge: Option.none(),
})

const measure = (backlog: Measurement) =>
  Effect.forEach(
    states,
    state =>
      Metric.update(
        Metric.withAttributes(backgroundJobs, {
          'app.job.queue': backlog.queue,
          'app.job.state': state,
        }),
        backlog[state],
      ),
    { discard: true },
  ).pipe(
    Effect.andThen(
      Metric.update(
        Metric.withAttributes(oldestReadyAge, { 'app.job.queue': backlog.queue }),
        backlog.oldestReadyAge.pipe(
          Option.map(Duration.toSeconds),
          Option.getOrElse(() => 0),
        ),
      ),
    ),
  )

export const makeJobBacklogRecorder = Effect.sync(() => {
  const measuredQueues = new Set<string>()
  let reportedFailures = new Set<string>()

  return Effect.gen(function* () {
    const jobBacklogReader = yield* JobBacklogReader
    const backlog = yield* jobBacklogReader.backlog
    const present = new Set(backlog.map(({ queue }) => queue))

    yield* Effect.forEach(
      backlog,
      queue =>
        measure(queue).pipe(
          Effect.andThen(
            Effect.logDebug('Background job backlog').pipe(
              Effect.annotateLogs(jobBacklogAnnotations(queue)),
            ),
          ),
        ),
      { discard: true },
    )
    yield* Effect.forEach(
      [...measuredQueues].filter(queue => !present.has(queue)),
      queue => measure(noJobs(queue)),
      { discard: true },
    )

    for (const queue of present) {
      measuredQueues.add(queue)
    }

    const failures = yield* jobBacklogReader.recentFailures
    const keyOf = ({ queue, id }: (typeof failures)[number]) => JSON.stringify([queue, id])

    yield* Effect.forEach(
      failures.filter(job => !reportedFailures.has(keyOf(job))),
      job =>
        Effect.logError('Background job is marked as failed').pipe(
          Effect.annotateLogs(failedJobAnnotations(job)),
        ),
      { discard: true },
    )

    reportedFailures = new Set(failures.map(keyOf))

    return backlog
  }).pipe(Effect.withSpan('Jobs.RecordJobBacklog.recordJobBacklog'))
})
