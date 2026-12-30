import { expect } from '@effect/vitest'
import { Data, Deferred, Duration, Effect, Layer, Option, Schedule, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { lastSettledAgo } from '~backend/testing/BackgroundJobStatements.js'
import { integration } from '~backend/testing/SharedApi.js'

import { JobBacklogReader } from './JobBacklogReader.js'
import { jobQueueStoreLayer, makeJobQueue } from './JobQueue.js'

const anyString: unknown = expect.any(String)

class Refused extends Data.TaggedError('Refused')<{ readonly message?: string }> {}

const pollInterval = '50 millis'

const Work = Schema.Struct({ outcome: Schema.Literals(['succeed', 'fail', 'hold']) })

const reading = Layer.mergeAll(
  jobQueueStoreLayer({ pollInterval }),
  JobBacklogReader.layer,
  SecureRandom.layerWebCrypto,
)

const newQueue = Effect.fnUntraced(function* () {
  const secureRandom = yield* SecureRandom.SecureRandom

  return yield* makeJobQueue({
    name: `backlog-${yield* secureRandom.uuidV7()}`,
    schema: Work,
    maxAttempts: 1,
  })
})

const backlogOf = (queue: string) =>
  JobBacklogReader.use(reader => reader.backlog).pipe(
    Effect.map(backlog => backlog.find(entry => entry.queue === queue)),
  )

const failuresOf = (queue: string) =>
  JobBacklogReader.use(reader =>
    Effect.all({ listed: reader.failedJobs, recent: reader.recentFailures }),
  ).pipe(
    Effect.map(({ listed, recent }) => ({
      listed: listed.filter(job => job.queue === queue),
      recent: recent.filter(job => job.queue === queue),
    })),
  )

integration('JobBacklogReader', it => {
  it.effect('counts the jobs nobody has taken as ready or scheduled for later', () =>
    Effect.gen(function* () {
      const jobBacklogReader = yield* JobBacklogReader
      const queue = yield* newQueue()

      const ready = yield* queue.offer({ outcome: 'succeed' })

      yield* queue.offer({ outcome: 'succeed' }, { id: ready })
      yield* queue.offer({ outcome: 'succeed' }, { delay: Duration.hours(1) })

      const backlog = yield* backlogOf(queue.name)

      expect(backlog).toMatchObject({
        ready: 1,
        scheduled: 1,
        running: 0,
        completed: 0,
        failed: 0,
        lastSettledAge: Option.none(),
      })
      expect(Option.isSome(backlog!.oldestReadyAge)).toBe(true)
      expect(yield* jobBacklogReader.isPending({ queue: queue.name, id: ready })).toBe(true)
      expect(yield* jobBacklogReader.isPending({ queue: 'another', id: ready })).toBe(false)
    }).pipe(Effect.provide(reading)),
  )

  it.effect('tells running, completed and failed jobs apart, with why they failed', () =>
    Effect.gen(function* () {
      const jobBacklogReader = yield* JobBacklogReader
      const queue = yield* newQueue()
      const release = yield* Deferred.make<void>()
      const held = yield* Deferred.make<void>()

      const completed = yield* queue.offer({ outcome: 'succeed' })
      const failed = yield* queue.offer({ outcome: 'fail' })

      yield* queue.offer({ outcome: 'hold' })
      yield* Effect.forkScoped(
        queue.process(({ outcome }) => {
          if (outcome === 'fail') {
            return Effect.fail(new Refused({ message: 'first line\nsecond line' }))
          }

          return outcome === 'hold'
            ? Deferred.succeed(held, undefined).pipe(Effect.andThen(Deferred.await(release)))
            : Effect.void
        }),
      )
      yield* Deferred.await(held)

      const backlog = yield* backlogOf(queue.name)
      const failures = yield* failuresOf(queue.name)

      yield* Deferred.succeed(release, undefined)

      expect(backlog).toMatchObject({
        ready: 0,
        scheduled: 0,
        running: 1,
        completed: 1,
        failed: 1,
        oldestReadyAge: Option.none(),
      })
      expect(Option.isSome(backlog!.lastSettledAge)).toBe(true)
      expect(yield* jobBacklogReader.isPending({ queue: queue.name, id: completed })).toBe(false)
      expect(failures.listed).toEqual([
        { queue: queue.name, id: failed, attempts: 1, lastFailure: anyString },
      ])
      expect(failures.listed[0]!.lastFailure).toContain('first line')
      expect(failures.listed[0]!.lastFailure).not.toContain('\n')
      expect(failures.recent).toEqual(failures.listed)
    }).pipe(Effect.provide(reading)),
  )

  it.effect('keeps listing a failure that is no longer recent', () =>
    Effect.gen(function* () {
      const queue = yield* newQueue()
      const id = yield* queue.offer({ outcome: 'fail' })

      yield* Effect.forkScoped(queue.process(() => Effect.fail(new Refused({}))))
      yield* failuresOf(queue.name).pipe(
        Effect.filterOrFail(failures => failures.recent.length > 0),
        Effect.retry(Schedule.spaced(pollInterval)),
      )
      yield* lastSettledAgo({ queue: queue.name, id }, Duration.hours(2))

      const failures = yield* failuresOf(queue.name)

      expect(failures.listed.map(job => job.id)).toEqual([id])
      expect(failures.recent).toEqual([])
    }).pipe(Effect.provide(reading)),
  )
})
