import { Effect } from 'effect'
import {
  failedJobAnnotations,
  jobBacklogAnnotations,
} from '~backend/runtime/jobs/JobBacklogModel.js'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'

import { readHeartbeat } from './Heartbeat.js'

export const reportWorkerStatus = Effect.fn('Worker.WorkerStatus.reportStatus')(function* (
  heartbeatFile: string,
) {
  const jobBacklogReader = yield* JobBacklogReader
  const heartbeat = yield* readHeartbeat(heartbeatFile)
  const backlog = yield* jobBacklogReader.backlog

  yield* Effect.logInfo('Worker heartbeat').pipe(Effect.annotateLogs(heartbeat))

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
    yield* jobBacklogReader.failedJobs,
    job =>
      Effect.logWarning('Failed background job').pipe(
        Effect.annotateLogs(failedJobAnnotations(job)),
      ),
    { discard: true },
  )
})
