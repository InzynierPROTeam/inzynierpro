import { Effect } from 'effect'

import { jobBacklogAnnotations } from '../domain/JobBacklogRules.js'
import { BackgroundJobsReader } from './BackgroundJobsReader.js'

export const reportJobStatus = Effect.fn('BackgroundJobs.reportJobStatus')(function* () {
  const backgroundJobsReader = yield* BackgroundJobsReader
  const backlog = yield* backgroundJobsReader.backlog

  if (backlog.length === 0) {
    yield* Effect.logInfo('No background jobs')
  }

  yield* Effect.forEach(
    backlog,
    queue =>
      Effect.logInfo('Background job backlog').pipe(
        Effect.annotateLogs(jobBacklogAnnotations(queue)),
      ),
    { discard: true },
  )

  yield* Effect.forEach(
    yield* backgroundJobsReader.failedJobs,
    job =>
      Effect.logWarning('Failed background job').pipe(
        Effect.annotateLogs({
          'app.job.queue': job.queue,
          'app.job.id': job.id,
          'app.job.attempt': job.attempts,
          'app.job.last_failure': job.lastFailure,
        }),
      ),
    { discard: true },
  )
})
