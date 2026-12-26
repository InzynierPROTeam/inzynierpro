import { expect } from '@effect/vitest'
import { DateTime, Effect, Layer } from 'effect'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'
import { jobQueueStoreLayer } from '~backend/runtime/jobs/JobQueue.js'
import { BusinessClock } from '~backend/testing/BusinessClock.js'
import { isKeptAfterFailure } from '~backend/testing/JobRetries.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { onOwnServer } from '~backend/testing/OwnServer.js'
import { integration } from '~backend/testing/SharedApi.js'

import { MaterialUpdateRunId } from '../../domain/MaterialUpdate.js'
import * as MaterialUpdateRunQueue from './MaterialUpdateRunQueue.js'

const queueing = Layer.mergeAll(MaterialUpdateRunQueue.layer, JobBacklogReader.layer).pipe(
  Layer.provideMerge(jobQueueStoreLayer({ pollInterval: '50 millis' })),
)

integration('MaterialUpdateRunQueue', shared => {
  shared.layer(onTestDatabase(queueing))(it => {
    it.effect('offers one run for a day in Warsaw', () =>
      Effect.gen(function* () {
        const jobBacklogReader = yield* JobBacklogReader
        const { name } = yield* MaterialUpdateRunQueue.MaterialUpdateRunQueue

        const isOffered = (day: string) =>
          jobBacklogReader.isPending({ queue: name, id: `material-update-run-${day}` })

        const businessClock = yield* BusinessClock

        yield* businessClock.set(DateTime.makeUnsafe('2030-05-01T22:30:00.000Z'))
        yield* MaterialUpdateRunQueue.offerTodaysRun
        yield* MaterialUpdateRunQueue.offerTodaysRun

        expect(yield* isOffered('2030-05-02')).toBe(true)
        expect(yield* isOffered('2030-05-01')).toBe(false)
      }),
    )
  })
})

integration('a failed job of the material updates', it => {
  it.effect('is kept for another attempt', () =>
    Effect.gen(function* () {
      const materialUpdateRunQueue = yield* MaterialUpdateRunQueue.MaterialUpdateRunQueue
      const runId = MaterialUpdateRunId.make('0198a000-0000-7000-8000-0000000000a1')

      expect(yield* isKeptAfterFailure(materialUpdateRunQueue, { runId })).toBe(true)
    }).pipe(Effect.provide(onOwnServer('retry_updates', queueing))),
  )
})

integration('the run of a day', it => {
  it.effect('waits for its hour', () =>
    Effect.gen(function* () {
      const jobBacklogReader = yield* JobBacklogReader
      const businessClock = yield* BusinessClock

      yield* businessClock.set(DateTime.makeUnsafe('2030-05-01T22:30:00.000Z'))
      yield* MaterialUpdateRunQueue.offerTodaysRun

      expect(yield* jobBacklogReader.backlog).toMatchObject([{ ready: 0, scheduled: 1 }])
    }).pipe(Effect.provide(onOwnServer('run_hour', queueing))),
  )
})
