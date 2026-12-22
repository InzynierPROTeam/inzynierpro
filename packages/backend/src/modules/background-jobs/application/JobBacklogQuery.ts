import { Effect, Metric } from 'effect'

import { jobBacklogAnnotations } from '../domain/job-backlog.rules.js'
import { BackgroundJobsReader } from './background-jobs.reader.js'

const backgroundJobs = Metric.gauge('app.background_jobs', {
  description: 'Background jobs of a queue in each state.',
})

export const recordJobBacklog = Effect.fn('BackgroundJobs.recordJobBacklog')(function* () {
  const backgroundJobsReader = yield* BackgroundJobsReader
  const backlog = yield* backgroundJobsReader.backlog

  yield* Effect.forEach(
    backlog,
    queue =>
      Effect.forEach(
        ['waiting', 'running', 'completed', 'failed'] as const,
        state =>
          Metric.update(
            Metric.withAttributes(backgroundJobs, {
              'app.job.queue': queue.queue,
              'app.job.state': state,
            }),
            queue[state],
          ),
        { discard: true },
      ).pipe(
        Effect.andThen(
          Effect.logDebug('Background job backlog').pipe(
            Effect.annotateLogs(jobBacklogAnnotations(queue)),
          ),
        ),
      ),
    { discard: true },
  )
})
