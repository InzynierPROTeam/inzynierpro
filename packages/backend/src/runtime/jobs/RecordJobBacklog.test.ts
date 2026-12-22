import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Logger, Metric, Option } from 'effect'

import { JobBacklogReader } from './JobBacklogReader.js'
import { makeJobBacklogRecorder } from './RecordJobBacklog.js'

const queue = 'recorded-queue'
const failure = { queue, id: 'job-1', attempts: 3, lastFailure: 'it broke' }

describe('recording of the job backlog', () => {
  it.effect('reports each failed job once and clears the gauges of an emptied queue', () =>
    Effect.gen(function* () {
      let pending = [
        {
          queue,
          waiting: 2,
          running: 1,
          completed: 0,
          failed: 1,
          oldestWaitingAge: Option.none(),
        },
      ]

      const errors: Array<string> = []

      const record = yield* makeJobBacklogRecorder

      const reader = Layer.succeed(JobBacklogReader, {
        isPending: () => Effect.succeed(false),
        backlog: Effect.sync(() => pending),
        failedJobs: Effect.succeed([]),
        recentFailures: Effect.sync(() => (pending.length === 0 ? [] : [failure])),
      })

      const recorder = Logger.make(({ logLevel, message }) => {
        if (logLevel === 'Error') {
          errors.push(String(message))
        }
      })

      const waiting = Metric.value(
        Metric.withAttributes(
          Metric.gauge('app.background_jobs', {
            description: 'Background jobs of a queue in each state.',
          }),
          { 'app.job.queue': queue, 'app.job.state': 'waiting' },
        ),
      )

      const run = record.pipe(Effect.provide([reader, Logger.layer([recorder])]))

      yield* run
      yield* run

      expect(errors).toStrictEqual(['Background job is marked as failed'])
      expect((yield* waiting).value).toBe(2)

      pending = []
      yield* run

      expect((yield* waiting).value).toBe(0)
    }),
  )
})
