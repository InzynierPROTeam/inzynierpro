import { Effect, Layer, Option, Schedule, type Scope } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { expect, test } from 'vitest'
import { BackgroundJobsReader } from '~backend/modules/background-jobs/application/BackgroundJobsReader.js'
import * as BackgroundJobsReaderPostgres from '~backend/modules/background-jobs/infrastructure/SqlBackgroundJobsReader.js'
import { makeJobQueue } from '~backend/runtime/jobs/JobQueue.js'
import {
  ControlledFailure,
  Greeting,
  makeTestStoreLayer,
  uniqueQueue,
} from '~backend/testing/legacy/JobQueue.js'

const testLayer = BackgroundJobsReaderPostgres.layer.pipe(Layer.provideMerge(makeTestStoreLayer()))

const run = <A, E>(effect: Effect.Effect<A, E, Layer.Success<typeof testLayer> | Scope.Scope>) =>
  Effect.runPromise(effect.pipe(Effect.scoped, Effect.provide(testLayer)))

const queueBacklog = (name: string) =>
  BackgroundJobsReader.use(backgroundJobsReader => backgroundJobsReader.backlog).pipe(
    Effect.map(backlog => backlog.find(entry => entry.queue === name)),
  )

test('a job failing every attempt is listed as failed', { timeout: 20_000 }, async () => {
  const name = uniqueQueue()

  const { id, backlog, failed } = await run(
    Effect.gen(function* () {
      const queue = yield* makeJobQueue({
        name,
        schema: Greeting,
        maxAttempts: 2,
        retrySchedule: Schedule.spaced('10 millis'),
      })

      const id = yield* queue.offer({ name: 'Ada' })

      yield* queue.process(() => Effect.fail(new ControlledFailure())).pipe(Effect.forkScoped)

      const backlog = yield* queueBacklog(name).pipe(
        Effect.repeat({
          schedule: Schedule.spaced('100 millis'),
          until: entry => entry?.failed === 1,
        }),
      )

      const failed = yield* BackgroundJobsReader.use(
        backgroundJobsReader => backgroundJobsReader.failedJobs,
      )

      return { id, backlog, failed: failed.filter(job => job.queue === name) }
    }),
  )

  expect(backlog).toMatchObject({ waiting: 0, running: 0, completed: 0, failed: 1 })
  expect(failed).toEqual([
    { queue: name, id, attempts: 2, lastFailure: expect.stringContaining('ControlledFailure') },
  ])
})

test('a job offered twice under one id is a single waiting job', async () => {
  const name = uniqueQueue()

  const backlog = await run(
    Effect.gen(function* () {
      const queue = yield* makeJobQueue({ name, schema: Greeting, maxAttempts: 2 })
      const id = SecureRandom.uuidV7Unsafe()

      yield* queue.offer({ name: 'Ewa' }, { id })
      yield* queue.offer({ name: 'Ewa' }, { id })

      return yield* queueBacklog(name)
    }),
  )

  expect(backlog).toMatchObject({ queue: name, waiting: 1, running: 0, completed: 0, failed: 0 })
  expect(backlog?.oldestWaitingAge.pipe(Option.isSome)).toBe(true)
})
