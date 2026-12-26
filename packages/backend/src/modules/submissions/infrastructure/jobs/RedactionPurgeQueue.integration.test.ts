import { expect } from '@effect/vitest'
import { Effect, Layer, Ref, Schedule } from 'effect'
import { TestClock } from 'effect/testing'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'
import { jobQueueStoreLayer } from '~backend/runtime/jobs/JobQueue.js'
import { isKeptAfterFailure } from '~backend/testing/JobRetries.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { onOwnServer } from '~backend/testing/OwnServer.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as RedactionPurgeQueue from './RedactionPurgeQueue.js'

const pollInterval = '50 millis'

const queueing = Layer.mergeAll(RedactionPurgeQueue.layer, JobBacklogReader.layer).pipe(
  Layer.provideMerge(jobQueueStoreLayer({ pollInterval })),
)

const offerAt = (time: `${number} minutes`) =>
  TestClock.adjust(time).pipe(
    Effect.andThen(RedactionPurgeQueue.offerHourlyPurge),
    Effect.provide(TestClock.layer()),
  )

integration('RedactionPurgeQueue', shared => {
  shared.layer(onTestDatabase(queueing))(it => {
    it.effect('takes one purge for each hour, however often it is offered', () =>
      Effect.gen(function* () {
        const redactionPurgeQueue = yield* RedactionPurgeQueue.RedactionPurgeQueue
        const jobBacklogReader = yield* JobBacklogReader
        const taken = yield* Ref.make<ReadonlyArray<string>>([])

        yield* Effect.forEach(['1 minutes', '59 minutes', '61 minutes'] as const, offerAt)

        yield* Effect.forkScoped(
          redactionPurgeQueue.process((_payload, job) =>
            Ref.update(taken, ids => [...ids, job.id]),
          ),
        )

        yield* Effect.forEach(['redaction-purge-0', 'redaction-purge-1'], id =>
          jobBacklogReader.isPending({ queue: redactionPurgeQueue.name, id }).pipe(
            Effect.filterOrFail(pending => !pending),
            Effect.retry(Schedule.spaced(pollInterval)),
          ),
        )

        expect((yield* Ref.get(taken)).toSorted()).toEqual([
          'redaction-purge-0',
          'redaction-purge-1',
        ])
      }),
    )
  })
})

integration('a failed job of the redaction purges', it => {
  it.effect('is kept for another attempt', () =>
    Effect.gen(function* () {
      const redactionPurgeQueue = yield* RedactionPurgeQueue.RedactionPurgeQueue

      expect(yield* isKeptAfterFailure(redactionPurgeQueue, {})).toBe(true)
    }).pipe(Effect.provide(onOwnServer('retry_redactions', queueing))),
  )
})
