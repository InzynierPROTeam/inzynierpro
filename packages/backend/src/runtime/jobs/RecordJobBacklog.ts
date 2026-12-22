import { Effect, Metric } from 'effect'

import { failedJobAnnotations, jobBacklogAnnotations } from './JobBacklogModel.js'
import { JobBacklogReader } from './JobBacklogReader.js'

const backgroundJobs = Metric.gauge('app.background_jobs', {
  description: 'Background jobs of a queue in each state.',
})

const states = ['waiting', 'running', 'completed', 'failed'] as const

const measure = (queue: string, counts: Record<(typeof states)[number], number>) =>
  Effect.forEach(
    states,
    state =>
      Metric.update(
        Metric.withAttributes(backgroundJobs, {
          'app.job.queue': queue,
          'app.job.state': state,
        }),
        counts[state],
      ),
    { discard: true },
  )

const noJobs = { waiting: 0, running: 0, completed: 0, failed: 0 }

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
        measure(queue.queue, queue).pipe(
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
      queue => measure(queue, noJobs),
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
  }).pipe(Effect.withSpan('BackgroundJobs.recordJobBacklog'))
})
