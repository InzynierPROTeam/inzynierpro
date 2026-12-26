import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'

import { expect } from '@effect/vitest'
import {
  Cause,
  Data,
  Deferred,
  Duration,
  Effect,
  Exit,
  Fiber,
  Layer,
  Logger,
  Metric,
  Option,
  Redacted,
  Schedule,
  Schema,
  Tracer,
} from 'effect'
import { SecureRandom } from 'effect/crypto'
import { PersistedQueue } from 'effect/persistence'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { integration } from '~backend/testing/SharedApi.js'
import { TestDatabase } from '~backend/testing/TestDatabase.js'
import { jobEffectProbe, transactionProbe } from '~backend/testing/TransactionProbeStatements.js'

import { ConsumedQueues } from './ConsumedQueues.js'
import { JobBacklogReader } from './JobBacklogReader.js'
import { jobQueueStoreLayer, makeJobQueue } from './JobQueue.js'

class Refused extends Data.TaggedError('Refused') {}

const offeredMessage = 'Background job offered'

integration('offering a job', it => {
  it.effect('is logged only when the transaction that offers it commits', () =>
    Effect.gen(function* () {
      const messages: Array<unknown> = []

      const recorder = Logger.make(({ message }) => {
        messages.push(...[message].flat())
      })

      const secureRandom = yield* SecureRandom.SecureRandom
      const transaction = yield* Transaction

      const queue = yield* makeJobQueue({
        name: `offer-log-${yield* secureRandom.uuidV7()}`,
        schema: Schema.Struct({}),
        maxAttempts: 1,
      })

      yield* Effect.gen(function* () {
        yield* transaction
          .run(queue.offer({}).pipe(Effect.andThen(Effect.fail(new Refused()))))
          .pipe(Effect.catchTag('Refused', () => Effect.void))

        expect(messages).not.toContain(offeredMessage)

        yield* transaction.run(
          queue
            .offer({})
            .pipe(
              Effect.tap(() => Effect.sync(() => expect(messages).not.toContain(offeredMessage))),
            ),
        )

        expect(messages).toContain(offeredMessage)
      }).pipe(Effect.provide(Logger.layer([recorder])))
    }).pipe(
      Effect.provide(
        Layer.mergeAll(Transaction.layer, jobQueueStoreLayer(), SecureRandom.layerWebCrypto),
      ),
    ),
  )
})

integration('a job that fails for the last time', it => {
  it.effect('stores which service failed', () =>
    Effect.gen(function* () {
      const secureRandom = yield* SecureRandom.SecureRandom

      const queue = yield* makeJobQueue({
        name: `stored-failure-${yield* secureRandom.uuidV7()}`,
        schema: Schema.Struct({}),
        maxAttempts: 1,
      })

      const worker = yield* Effect.forkChild(
        queue.process(() =>
          Effect.fail(
            new InfrastructureError({ service: 'ProbeStore', cause: new Error('unreachable') }),
          ),
        ),
      )

      yield* queue.offer({})

      const jobBacklogReader = yield* JobBacklogReader

      const stored = yield* jobBacklogReader.failedJobs.pipe(
        Effect.flatMap(jobs => Effect.fromNullishOr(jobs.find(job => job.queue === queue.name))),
        Effect.retry(Schedule.spaced('50 millis')),
      )

      yield* Fiber.interrupt(worker)

      expect(stored.lastFailure).toContain('ProbeStore failed')
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          jobQueueStoreLayer({ pollInterval: '50 millis' }),
          JobBacklogReader.layer,
          SecureRandom.layerWebCrypto,
        ),
      ),
    ),
  )
})

const pollInterval = '50 millis'

const queueing = Layer.mergeAll(
  Transaction.layer,
  jobQueueStoreLayer({ pollInterval }),
  JobBacklogReader.layer,
  SecureRandom.layerWebCrypto,
)

const probeQueue = Effect.fnUntraced(function* (name: string) {
  const secureRandom = yield* SecureRandom.SecureRandom

  return {
    name: `${name}-${yield* secureRandom.uuidV7()}`,
    schema: Schema.Struct({}),
    maxAttempts: 3,
  }
})

const untilSettled = Effect.fnUntraced(function* (queue: string, id: string) {
  const jobBacklogReader = yield* JobBacklogReader

  yield* jobBacklogReader.isPending({ queue, id }).pipe(
    Effect.filterOrFail(pending => !pending),
    Effect.retry(Schedule.spaced(pollInterval)),
  )
})

integration('a job offered in the transaction of a business change', it => {
  it.effect('is gone when the change rolls back', () =>
    Effect.gen(function* () {
      const transaction = yield* Transaction
      const jobBacklogReader = yield* JobBacklogReader
      const table = yield* transactionProbe('job_rollback_probe')
      const queue = yield* makeJobQueue(yield* probeQueue('rollback'))
      const id = 'rolled-back'

      yield* transaction
        .run(
          table
            .add(1)
            .pipe(
              Effect.andThen(queue.offer({}, { id })),
              Effect.andThen(Effect.fail(new Refused())),
            ),
        )
        .pipe(Effect.catchTag('Refused', () => Effect.void))

      expect(yield* table.values).toEqual([])
      expect(yield* jobBacklogReader.isPending({ queue: queue.name, id })).toBe(false)
    }).pipe(Effect.provide(queueing)),
  )

  it.effect('takes the change with it when it cannot be written', () =>
    Effect.gen(function* () {
      const transaction = yield* Transaction
      const table = yield* transactionProbe('job_write_failure_probe')
      const queue = yield* makeJobQueue(yield* probeQueue('write-failure'))

      // EXTERNAL: PostgreSQL refuses a zero byte in text, which makes writing this job fail.
      const error = yield* transaction
        .run(table.add(1).pipe(Effect.andThen(queue.offer({}, { id: '\u0000' }))))
        .pipe(Effect.flip)

      expect(error).toHaveProperty('_tag', 'PersistedQueueError')
      expect(yield* table.values).toEqual([])
    }).pipe(Effect.provide(queueing)),
  )

  it.effect('is invisible until the commit and then runs with the change in place', () =>
    Effect.gen(function* () {
      const transaction = yield* Transaction
      const jobBacklogReader = yield* JobBacklogReader
      const table = yield* transactionProbe('job_visibility_probe')
      const queue = yield* makeJobQueue(yield* probeQueue('visibility'))
      const offered = yield* Deferred.make<string>()
      const commit = yield* Deferred.make<void>()
      const seenByWorker = yield* Deferred.make<ReadonlyArray<number>>()

      const writer = yield* Effect.forkChild(
        transaction.run(
          Effect.gen(function* () {
            yield* table.add(1)
            yield* Deferred.succeed(offered, yield* queue.offer({}))
            yield* Deferred.await(commit)
          }),
        ),
      )

      const id = yield* Deferred.await(offered)

      expect(yield* jobBacklogReader.isPending({ queue: queue.name, id })).toBe(false)

      yield* Deferred.succeed(commit, undefined)
      yield* Fiber.join(writer)

      expect(yield* jobBacklogReader.isPending({ queue: queue.name, id })).toBe(true)

      const worker = yield* Effect.forkChild(
        queue.process(() =>
          table.values.pipe(Effect.flatMap(values => Deferred.succeed(seenByWorker, values))),
        ),
      )

      expect(yield* Deferred.await(seenByWorker)).toEqual([1])

      yield* untilSettled(queue.name, id)
      yield* Fiber.interrupt(worker)
    }).pipe(Effect.provide(queueing)),
  )
})

integration('a job delivered to workers', it => {
  it.effect('comes again under the same id when a worker stops before acknowledging it', () =>
    Effect.gen(function* () {
      const probe = yield* jobEffectProbe('job_redelivery_probe')
      const queue = yield* makeJobQueue(yield* probeQueue('redelivery'))
      const effectApplied = yield* Deferred.make<void>()
      const deliveries: Array<string> = []

      const handler = (_: Readonly<Record<string, never>>, job: { readonly id: string }) =>
        Effect.gen(function* () {
          yield* probe.applyOnce(job.id)
          deliveries.push(job.id)

          if (deliveries.length === 1) {
            yield* Deferred.succeed(effectApplied, undefined)

            return yield* Effect.never
          }
        })

      const id = yield* queue.offer({})
      const stopped = yield* Effect.forkChild(queue.process(handler))

      yield* Deferred.await(effectApplied)
      yield* Fiber.interrupt(stopped)

      const next = yield* Effect.forkChild(queue.process(handler))

      yield* untilSettled(queue.name, id)
      yield* Fiber.interrupt(next)

      expect(deliveries).toEqual([id, id])
      expect(yield* probe.applied).toEqual([id])
    }).pipe(Effect.provide(queueing)),
  )

  it.effect('goes to one of two workers that run at the same time', () =>
    Effect.gen(function* () {
      const options = yield* probeQueue('parallel')
      const queue = yield* makeJobQueue(options)
      const deliveries: Array<{ readonly worker: string; readonly id: string }> = []
      const firstBusy = yield* Deferred.make<void>()
      const secondBusy = yield* Deferred.make<void>()
      const ids = yield* Effect.forEach(Array.from({ length: 6 }), () => queue.offer({}))

      const startWorker = (worker: string, busy: Deferred.Deferred<void>) =>
        makeJobQueue(options).pipe(
          Effect.flatMap(workerQueue =>
            workerQueue.process((_, job) =>
              Effect.gen(function* () {
                deliveries.push({ worker, id: job.id })
                yield* Deferred.succeed(busy, undefined)
                yield* Deferred.await(firstBusy)
                yield* Deferred.await(secondBusy)
              }),
            ),
          ),
          Effect.provide(Layer.fresh(jobQueueStoreLayer({ pollInterval }))),
          Effect.forkChild,
        )

      const workers = [
        yield* startWorker('first', firstBusy),
        yield* startWorker('second', secondBusy),
      ]

      yield* Effect.forEach(ids, id => untilSettled(queue.name, id))
      yield* Fiber.interruptAll(workers)

      expect(deliveries.map(delivery => delivery.id).toSorted()).toEqual(ids.toSorted())
      expect(new Set(deliveries.map(delivery => delivery.worker))).toEqual(
        new Set(['first', 'second']),
      )
    }).pipe(Effect.provide(queueing)),
  )
})

const backlogOf = Effect.fnUntraced(function* (queue: string) {
  const jobBacklogReader = yield* JobBacklogReader
  const backlog = yield* jobBacklogReader.backlog

  return yield* Effect.fromNullishOr(backlog.find(entry => entry.queue === queue))
})

const attemptsMeasured = (queue: string, outcome: string) =>
  Metric.value(
    Metric.withAttributes(
      Metric.timer('app.background_jobs.duration', {
        description: 'Time a worker spent on one attempt of a job.',
      }),
      { 'app.job.queue': queue, 'app.job.outcome': outcome },
    ),
  ).pipe(Effect.map(({ count }) => count))

const delayMeasured = (queue: string) =>
  Metric.value(
    Metric.withAttributes(
      Metric.timer('app.background_jobs.delay', {
        description: 'Time a ready job waited before a worker took it.',
      }),
      { 'app.job.queue': queue },
    ),
  )

integration('the delay of a job', it => {
  it.effect('is the time it waited, ready, for a worker to take it', () =>
    Effect.gen(function* () {
      const queue = yield* makeJobQueue(yield* probeQueue('delay'))
      const waited = Duration.millis(200)
      const id = yield* queue.offer({})

      yield* backlogOf(queue.name).pipe(
        Effect.filterOrFail(entry =>
          Option.exists(entry.oldestReadyAge, age => Duration.isGreaterThan(age, waited)),
        ),
        Effect.retry(Schedule.spaced(pollInterval)),
      )

      const worker = yield* Effect.forkChild(queue.process(() => Effect.void))

      yield* untilSettled(queue.name, id)
      yield* Fiber.interrupt(worker)

      const measured = yield* delayMeasured(queue.name)

      expect(measured.count).toBe(1)
      expect(measured.sum).toBeGreaterThan(Duration.toMillis(waited))
    }).pipe(Effect.provide(queueing)),
  )

  it.effect('leaves out the time for which it was scheduled', () =>
    Effect.gen(function* () {
      const queue = yield* makeJobQueue(yield* probeQueue('scheduled-delay'))
      const scheduledFor = Duration.seconds(2)
      const worker = yield* Effect.forkChild(queue.process(() => Effect.void))
      const id = yield* queue.offer({}, { delay: scheduledFor })

      yield* untilSettled(queue.name, id)
      yield* Fiber.interrupt(worker)

      const measured = yield* delayMeasured(queue.name)

      expect(measured.count).toBe(1)
      expect(measured.sum).toBeLessThan(Duration.toMillis(scheduledFor))
    }).pipe(Effect.provide(queueing)),
  )
})

integration('a consumer of a queue', it => {
  it.effect('registers the queue it consumes', () =>
    Effect.gen(function* () {
      const consumedQueues = yield* ConsumedQueues
      const queue = yield* makeJobQueue(yield* probeQueue('registered'))

      expect(yield* consumedQueues.names).not.toContain(queue.name)

      const worker = yield* Effect.forkChild(queue.process(() => Effect.void))
      const id = yield* queue.offer({})

      yield* untilSettled(queue.name, id)
      yield* Fiber.interrupt(worker)

      expect(yield* consumedQueues.names).toContain(queue.name)
    }).pipe(Effect.provide(queueing)),
  )
})

const firstRetryDelay = Duration.millis(300)

integration('a failed job', it => {
  it.effect('is retried after growing delays until its handler succeeds', () =>
    Effect.gen(function* () {
      const queue = yield* makeJobQueue({
        ...(yield* probeQueue('backoff')),
        retrySchedule: Schedule.exponential(firstRetryDelay),
      })

      const deliveries: Array<{ readonly attempts: number; readonly at: number }> = []

      const worker = yield* Effect.forkChild(
        queue.process((_, job) =>
          Effect.suspend(() => {
            deliveries.push({ attempts: job.attempts, at: performance.now() })

            return job.attempts < 3 ? Effect.fail(new Refused()) : Effect.void
          }),
        ),
      )

      const id = yield* queue.offer({})

      yield* untilSettled(queue.name, id)
      yield* Fiber.interrupt(worker)

      expect(deliveries.map(delivery => delivery.attempts)).toEqual([1, 2, 3])

      const [first = 0, second = 0, third = 0] = deliveries.map(delivery => delivery.at)

      expect(second - first).toBeGreaterThanOrEqual(Duration.toMillis(firstRetryDelay))
      expect(third - second).toBeGreaterThanOrEqual(2 * Duration.toMillis(firstRetryDelay))
      expect(yield* attemptsMeasured(queue.name, 'retried')).toBe(2)
      expect(yield* attemptsMeasured(queue.name, 'completed')).toBe(1)
    }).pipe(Effect.provide(queueing)),
  )

  it.effect('is scheduled for later rather than ready while it waits for its retry', () =>
    Effect.gen(function* () {
      const queue = yield* makeJobQueue(yield* probeQueue('default-backoff'))
      const worker = yield* Effect.forkChild(queue.process(() => Effect.fail(new Refused())))

      yield* queue.offer({})

      const backlog = yield* backlogOf(queue.name).pipe(
        Effect.filterOrFail(entry => entry.scheduled === 1),
        Effect.retry(Schedule.spaced(pollInterval)),
      )

      yield* Fiber.interrupt(worker)

      expect(backlog).toMatchObject({ ready: 0, scheduled: 1, running: 0, failed: 0 })
      expect(backlog.oldestReadyAge).toEqual(Option.none())
      expect(Option.isSome(backlog.lastSettledAge)).toBe(true)
    }).pipe(Effect.provide(queueing)),
  )
})

integration('a worker that stops during a job', it => {
  it.effect('releases it without counting the attempt', () =>
    Effect.gen(function* () {
      const queue = yield* makeJobQueue({ ...(yield* probeQueue('release')), maxAttempts: 1 })
      const started = yield* Deferred.make<void>()
      const redelivered = yield* Deferred.make<number>()

      const stopping = yield* Effect.forkChild(
        queue.process(() =>
          Deferred.succeed(started, undefined).pipe(Effect.andThen(Effect.never)),
        ),
      )

      const id = yield* queue.offer({})

      yield* Deferred.await(started)

      expect(yield* backlogOf(queue.name)).toMatchObject({ ready: 0, running: 1 })

      yield* Fiber.interrupt(stopping)

      const released = yield* backlogOf(queue.name)

      expect(released).toMatchObject({ ready: 1, running: 0, failed: 0 })
      expect(Option.isSome(released.oldestReadyAge)).toBe(true)

      const next = yield* Effect.forkChild(
        queue.process((_, job) => Deferred.succeed(redelivered, job.attempts)),
      )

      expect(yield* Deferred.await(redelivered)).toBe(1)

      yield* untilSettled(queue.name, id)
      yield* Fiber.interrupt(next)

      expect(yield* attemptsMeasured(queue.name, 'released')).toBe(1)
    }).pipe(Effect.provide(queueing)),
  )
})

const storeThatTakes = (take: PersistedQueue.PersistedQueueStore['Service']['take']) =>
  Layer.fresh(PersistedQueue.layer).pipe(
    Layer.merge(ConsumedQueues.layer),
    Layer.provide(
      Layer.succeed(PersistedQueue.PersistedQueueStore, {
        offer: () => Effect.void,
        take,
        cleanup: () => Effect.void,
      }),
    ),
  )

const unavailable = new PersistedQueue.PersistedQueueError({ message: 'The store is unavailable' })

const failedAcknowledgement = new Error('acknowledgement failed')

const processOnce = (take: PersistedQueue.PersistedQueueStore['Service']['take']) =>
  Effect.gen(function* () {
    const queue = yield* makeJobQueue(yield* probeQueue('unavailable'))

    return yield* Effect.exit(queue.process(() => Effect.fail(new Refused())))
  }).pipe(
    Effect.provide(Layer.mergeAll(storeThatTakes(take), SecureRandom.layerWebCrypto)),
    Effect.map(exit => (Exit.isFailure(exit) ? Cause.pretty(exit.cause) : '')),
  )

integration('a consumer of a queue that fails', it => {
  it.effect('fails when it cannot take a job', () =>
    Effect.gen(function* () {
      expect(yield* processOnce(() => Effect.fail(unavailable))).toContain(
        'The store is unavailable',
      )
    }),
  )

  it.effect('fails when a failed job cannot be acknowledged', () =>
    Effect.gen(function* () {
      const failure = yield* processOnce(() =>
        Effect.addFinalizer(() => Effect.die(failedAcknowledgement)).pipe(
          Effect.as({ id: 'job', attempts: 1, element: { payload: {}, trace: null } }),
        ),
      )

      expect(failure).toContain('acknowledgement failed')
    }),
  )
})

integration('the trace of a job', it => {
  it.effect('is that of the operation that offered it', () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = []

      const tracer = Tracer.make({
        span: options => {
          const span = new Tracer.NativeSpan(options)

          spans.push(span)

          return span
        },
      })

      yield* Effect.gen(function* () {
        const queue = yield* makeJobQueue(yield* probeQueue('trace'))

        const offeredIn = yield* queue
          .offer({})
          .pipe(Effect.andThen(Effect.currentSpan), Effect.withSpan('Test.request'))

        const done = yield* Deferred.make<void>()

        const worker = yield* Effect.forkChild(
          queue.process(() => Deferred.succeed(done, undefined)),
        )

        yield* Deferred.await(done)
        yield* Fiber.interrupt(worker)

        const processed = spans.find(span => span.name === 'Jobs.JobQueue.process')

        expect(processed?.traceId).toBe(offeredIn.traceId)
        expect(processed?.attributes.get('app.job.attempt')).toBe(1)
      }).pipe(Effect.withTracer(tracer))
    }).pipe(Effect.provide(queueing)),
  )
})

const workerScript = fileURLToPath(new URL('../../testing/JobQueueWorker.ts', import.meta.url))

const startedThenKilled = (queue: string, databaseUrl: string) =>
  Effect.promise(async () => {
    const worker = spawn(process.execPath, ['--import', 'tsx', workerScript, queue], {
      env: { ...process.env, DATABASE_URL: databaseUrl },
      stdio: ['ignore', 'pipe', 'inherit'],
    })

    const exited = once(worker, 'exit')

    try {
      for await (const line of createInterface({ input: worker.stdout })) {
        if (line === 'JOB_STARTED') {
          break
        }
      }
    } finally {
      worker.kill('SIGKILL')
    }

    await exited
  })

integration('a job held by a killed worker', it => {
  it.effect('is taken again once its lock expires', () =>
    Effect.gen(function* () {
      const testDatabase = yield* TestDatabase
      const queue = yield* makeJobQueue(yield* probeQueue('killed'))

      yield* queue.offer({})
      yield* startedThenKilled(queue.name, Redacted.value(testDatabase.url))

      const redelivered = yield* Deferred.make<number>()

      const next = yield* Effect.forkChild(
        queue.process((_, job) => Deferred.succeed(redelivered, job.attempts)),
      )

      expect(yield* Deferred.await(redelivered)).toBe(2)

      yield* Fiber.interrupt(next)
    }).pipe(
      Effect.provide(
        Layer.fresh(
          Layer.mergeAll(
            jobQueueStoreLayer({ pollInterval, lockExpiration: '1 second' }),
            SecureRandom.layerWebCrypto,
          ),
        ),
      ),
    ),
  )
})
