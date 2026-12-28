import { describe, expect, it } from '@effect/vitest'
import {
  Deferred,
  Duration,
  Effect,
  FileSystem,
  Layer,
  Option,
  PlatformError,
  Ref,
  type Scope,
} from 'effect'
import { PersistedQueue } from 'effect/persistence'
import { TestClock } from 'effect/testing'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { ConsumedQueues } from '~backend/runtime/jobs/ConsumedQueues.js'
import type { JobBacklog } from '~backend/runtime/jobs/JobBacklogModel.js'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'

import { readHeartbeat } from './Heartbeat.js'
import type { Supervise } from './Supervision.js'
import * as WorkerApplication from './WorkerApplication.js'
import { WorkerReleases } from './WorkerReleases.js'

const heartbeatFile = '/heartbeat.json'

const inMemoryFiles = Layer.sync(FileSystem.FileSystem, () => {
  const files = new Map<string, string>()

  return FileSystem.makeNoop({
    writeFileString: (path, content) => Effect.sync(() => void files.set(path, content)),
    readFileString: path => {
      const content = files.get(path)

      return content === undefined
        ? Effect.fail(PlatformError.badArgument({ module: 'FileSystem', method: 'readFileString' }))
        : Effect.succeed(content)
    },
  })
})

const consumedQueue = 'consumed-queue'

const queuedFor = (minutes: number, running = 0, queue = consumedQueue): JobBacklog => ({
  queue,
  ready: 1,
  scheduled: 0,
  running,
  completed: 0,
  failed: 0,
  oldestReadyAge: Option.some(Duration.minutes(minutes)),
  lastSettledAge: Option.none(),
})

const consumingTheQueue = () =>
  ConsumedQueues.use(consumedQueues => consumedQueues.register(consumedQueue))

const workerReading = (
  reachable: Ref.Ref<boolean>,
  queues: Ref.Ref<ReadonlyArray<JobBacklog>>,
  {
    consume = consumingTheQueue,
    report = () => Effect.void,
    store = PersistedQueue.layerStoreMemory,
  }: {
    readonly consume?: (
      supervise: Supervise,
    ) => Effect.Effect<void, never, ConsumedQueues | Scope.Scope>
    readonly report?: (release: string) => Effect.Effect<void>
    readonly store?: Layer.Layer<PersistedQueue.PersistedQueueStore>
  } = {},
) => {
  const backlog = Effect.flatMap(Ref.get(reachable), isReachable =>
    isReachable
      ? Ref.get(queues)
      : Effect.fail(new InfrastructureError({ service: 'JobBacklogReader', cause: 'down' })),
  )

  const reader = Layer.succeed(JobBacklogReader, {
    isPending: () => Effect.succeed(false),
    backlog,
    failedJobs: Effect.succeed([]),
    recentFailures: Effect.succeed([]),
  })

  return WorkerApplication.layer(consume, { heartbeatFile, release: 'release' }).pipe(
    Layer.provide([reader, ConsumedQueues.layer, store, Layer.mock(WorkerReleases)({ report })]),
  )
}

const heartbeat = readHeartbeat(heartbeatFile)

const alive = Effect.map(heartbeat, found => found['app.worker.alive'])

describe('job cleanup', () => {
  it.effect('keeps completed jobs for thirty days and failed ones for a year', () =>
    Effect.gen(function* () {
      const reachable = yield* Ref.make(true)
      const queues = yield* Ref.make<ReadonlyArray<JobBacklog>>([])
      const retention = yield* Deferred.make<unknown>()

      const store = Layer.mock(PersistedQueue.PersistedQueueStore)({
        cleanup: options => Deferred.succeed(retention, options),
      })

      yield* Effect.gen(function* () {
        expect(yield* Deferred.await(retention)).toStrictEqual({
          timeToLive: Duration.days(30),
          failedTimeToLive: Duration.days(365),
        })
      }).pipe(Effect.provide(workerReading(reachable, queues, { store })))
    }).pipe(Effect.provide(inMemoryFiles)),
  )
})

describe('worker health', () => {
  it.effect('stops the heartbeat while the job backlog cannot be read', () =>
    Effect.gen(function* () {
      const reachable = yield* Ref.make(true)
      const queues = yield* Ref.make<ReadonlyArray<JobBacklog>>([])

      yield* Effect.gen(function* () {
        yield* TestClock.adjust('1 second')

        expect(yield* alive).toBe(true)

        yield* TestClock.adjust('5 minutes')

        expect(yield* alive).toBe(true)

        yield* Ref.set(reachable, false)
        yield* TestClock.adjust('5 minutes')

        expect(yield* alive).toBe(false)

        yield* Ref.set(reachable, true)
        yield* TestClock.adjust('2 minutes')

        expect(yield* alive).toBe(true)
      }).pipe(Effect.provide(workerReading(reachable, queues)))
    }).pipe(Effect.provide(inMemoryFiles)),
  )

  it.effect('writes its first heartbeat only after the job backlog has been read', () =>
    Effect.gen(function* () {
      const reachable = yield* Ref.make(false)
      const queues = yield* Ref.make<ReadonlyArray<JobBacklog>>([])

      yield* Effect.gen(function* () {
        yield* TestClock.adjust('30 seconds')

        expect(yield* heartbeat).toStrictEqual({ 'app.worker.alive': false })

        yield* Ref.set(reachable, true)
        yield* TestClock.adjust('30 seconds')

        expect(yield* alive).toBe(true)
      }).pipe(Effect.provide(workerReading(reachable, queues)))
    }).pipe(Effect.provide(inMemoryFiles)),
  )

  it.effect('stops the heartbeat while ready jobs stay untaken', () =>
    Effect.gen(function* () {
      const reachable = yield* Ref.make(true)
      const queues = yield* Ref.make<ReadonlyArray<JobBacklog>>([queuedFor(5)])

      yield* Effect.gen(function* () {
        yield* TestClock.adjust('30 seconds')

        expect(yield* alive).toBe(true)

        yield* TestClock.adjust('5 minutes')

        expect(yield* alive).toBe(false)

        yield* Ref.set(queues, [queuedFor(5, 1)])
        yield* TestClock.adjust('2 minutes')

        expect(yield* alive).toBe(true)

        yield* Ref.set(queues, [
          { ...queuedFor(5), lastSettledAge: Option.some(Duration.seconds(1)) },
        ])
        yield* TestClock.adjust('5 minutes')

        expect(yield* alive).toBe(true)
      }).pipe(Effect.provide(workerReading(reachable, queues)))
    }).pipe(Effect.provide(inMemoryFiles)),
  )

  it.effect('stays healthy while jobs wait in a queue it does not consume', () =>
    Effect.gen(function* () {
      const reachable = yield* Ref.make(true)
      const queues = yield* Ref.make<ReadonlyArray<JobBacklog>>([queuedFor(5, 0, 'removed-queue')])

      yield* Effect.gen(function* () {
        yield* TestClock.adjust('5 minutes')

        expect(yield* alive).toBe(true)
      }).pipe(Effect.provide(workerReading(reachable, queues)))
    }).pipe(Effect.provide(inMemoryFiles)),
  )

  it.effect('reports its release once it has settled', () =>
    Effect.gen(function* () {
      const reachable = yield* Ref.make(true)
      const queues = yield* Ref.make<ReadonlyArray<JobBacklog>>([])
      const reports = yield* Ref.make(0)
      const report = () => Ref.update(reports, count => count + 1)

      yield* Effect.gen(function* () {
        yield* TestClock.adjust('5 minutes')

        expect(yield* Ref.get(reports)).toBeGreaterThan(0)
      }).pipe(Effect.provide(workerReading(reachable, queues, { report })))
    }).pipe(Effect.provide(inMemoryFiles)),
  )

  it.effect('never reports its release when ready jobs stay untaken from the start', () =>
    Effect.gen(function* () {
      const reachable = yield* Ref.make(true)
      const queues = yield* Ref.make<ReadonlyArray<JobBacklog>>([])
      const reports = yield* Ref.make(0)
      const report = () => Ref.update(reports, count => count + 1)

      yield* Effect.gen(function* () {
        yield* TestClock.adjust('90 seconds')
        yield* Ref.set(queues, [queuedFor(5)])
        yield* TestClock.adjust('10 minutes')

        expect(yield* Ref.get(reports)).toBe(0)
      }).pipe(Effect.provide(workerReading(reachable, queues, { report })))
    }).pipe(Effect.provide(inMemoryFiles)),
  )

  it.effect('never reports its release when a consumer keeps failing', () =>
    Effect.gen(function* () {
      const reachable = yield* Ref.make(true)
      const queues = yield* Ref.make<ReadonlyArray<JobBacklog>>([])
      const reports = yield* Ref.make(0)
      const report = () => Ref.update(reports, count => count + 1)
      const consume = (supervise: Supervise) => supervise('broken', Effect.die('broken'))

      yield* Effect.gen(function* () {
        yield* TestClock.adjust('10 minutes')

        expect(yield* Ref.get(reports)).toBe(0)
      }).pipe(Effect.provide(workerReading(reachable, queues, { consume, report })))
    }).pipe(Effect.provide(inMemoryFiles)),
  )
})
