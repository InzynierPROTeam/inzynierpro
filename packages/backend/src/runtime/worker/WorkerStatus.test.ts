import { describe, expect, it } from '@effect/vitest'
import { Duration, Effect, FileSystem, Layer, Logger, Option, References } from 'effect'
import { TestClock } from 'effect/testing'
import type { FailedJob, JobBacklog } from '~backend/runtime/jobs/JobBacklogModel.js'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'

import { reportWorkerStatus } from './WorkerStatus.js'

const backlog: JobBacklog = {
  queue: 'emails',
  ready: 1,
  scheduled: 0,
  running: 0,
  completed: 0,
  failed: 1,
  oldestReadyAge: Option.some(Duration.seconds(5)),
  lastSettledAge: Option.none(),
}

const failure: FailedJob = { queue: 'emails', id: 'job-1', attempts: 3, lastFailure: 'it broke' }

const heartbeat = Layer.succeed(
  FileSystem.FileSystem,
  FileSystem.makeNoop({
    readFileString: () =>
      Effect.succeed('{"release":"abc","writtenAt":"1970-01-01T00:00:00.000Z"}'),
  }),
)

const reported = Effect.fnUntraced(function* (
  queues: ReadonlyArray<JobBacklog>,
  failedJobs: ReadonlyArray<FailedJob>,
) {
  const lines: Array<object> = []

  const recorder = Logger.make(({ fiber, message, logLevel }) => {
    lines.push({
      level: logLevel,
      message: [message].flat().join(' '),
      ...fiber.getRef(References.CurrentLogAnnotations),
    })
  })

  yield* TestClock.adjust('10 seconds')
  yield* reportWorkerStatus('/heartbeat.json').pipe(
    Effect.provide(
      Layer.mergeAll(
        heartbeat,
        Logger.layer([recorder]),
        Layer.mock(JobBacklogReader)({
          backlog: Effect.succeed(queues),
          failedJobs: Effect.succeed(failedJobs),
        }),
      ),
    ),
  )

  return lines
})

describe('WorkerStatus', () => {
  it.effect('logs the heartbeat, every queue and every failed job', () =>
    Effect.gen(function* () {
      expect(yield* reported([backlog], [failure])).toMatchObject([
        {
          level: 'Info',
          message: 'Worker heartbeat',
          'app.worker.alive': true,
          'app.worker.release': 'abc',
          'app.worker.heartbeat_age_seconds': 10,
        },
        { level: 'Info', message: 'Background job backlog', 'app.job.queue': 'emails' },
        { level: 'Warn', message: 'Failed background job', 'app.job.id': 'job-1' },
      ])
    }),
  )

  it.effect('says so when there is no job at all', () =>
    Effect.gen(function* () {
      expect(yield* reported([], [])).toMatchObject([
        { message: 'Worker heartbeat' },
        { message: 'No background jobs' },
      ])
    }),
  )
})
