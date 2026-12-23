import { describe, expect, it } from '@effect/vitest'
import { Duration, Effect, Layer, Logger, Metric, Option } from 'effect'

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
          ready: 2,
          scheduled: 1,
          running: 1,
          completed: 0,
          failed: 1,
          oldestReadyAge: Option.some(Duration.seconds(90)),
          lastSettledAge: Option.none(),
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

      const jobsInState = (state: string) =>
        Metric.value(
          Metric.withAttributes(
            Metric.gauge('app.background_jobs', {
              description: 'Background jobs of a queue in each state.',
            }),
            { 'app.job.queue': queue, 'app.job.state': state },
          ),
        ).pipe(Effect.map(({ value }) => value))

      const oldestReadyAge = Metric.value(
        Metric.withAttributes(
          Metric.gauge('app.background_jobs.oldest_ready_age', {
            description: 'Seconds the longest-ready job of a queue has waited for a worker.',
          }),
          { 'app.job.queue': queue },
        ),
      ).pipe(Effect.map(({ value }) => value))

      const run = record.pipe(Effect.provide([reader, Logger.layer([recorder])]))

      yield* run
      yield* run

      expect(errors).toStrictEqual(['Background job is marked as failed'])
      expect(yield* jobsInState('ready')).toBe(2)
      expect(yield* jobsInState('scheduled')).toBe(1)
      expect(yield* oldestReadyAge).toBe(90)

      pending = []
      yield* run

      expect(yield* jobsInState('ready')).toBe(0)
      expect(yield* jobsInState('scheduled')).toBe(0)
      expect(yield* oldestReadyAge).toBe(0)
    }),
  )
})
