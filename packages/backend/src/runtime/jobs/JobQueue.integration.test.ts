import { expect } from '@effect/vitest'
import { Data, Effect, Fiber, Layer, Logger, Schedule, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { Transaction } from '~backend/database/Transaction.js'
import { BackgroundJobsReader } from '~backend/modules/background-jobs/application/BackgroundJobsReader.js'
import * as BackgroundJobs from '~backend/modules/background-jobs/layers.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { integration } from '~backend/testing/SharedApi.js'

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

      const backgroundJobsReader = yield* BackgroundJobsReader

      const stored = yield* backgroundJobsReader.failedJobs.pipe(
        Effect.flatMap(jobs => Effect.fromNullishOr(jobs.find(job => job.queue === queue.name))),
        Effect.retry(Schedule.spaced('50 millis')),
      )

      yield* Fiber.interrupt(worker)

      expect(stored.lastFailure).toContain('ProbeStore failed')
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          jobQueueStoreLayer({ pollInterval: '50 millis' }),
          BackgroundJobs.adapters,
          SecureRandom.layerWebCrypto,
        ),
      ),
    ),
  )
})
