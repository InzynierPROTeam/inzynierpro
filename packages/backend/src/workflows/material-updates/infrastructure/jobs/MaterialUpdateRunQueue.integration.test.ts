import { expect } from '@effect/vitest'
import { DateTime, Effect, Layer } from 'effect'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'
import { jobQueueStoreLayer } from '~backend/runtime/jobs/JobQueue.js'
import { BusinessClock } from '~backend/testing/BusinessClock.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as MaterialUpdateRunQueue from './MaterialUpdateRunQueue.js'

const queueing = Layer.mergeAll(MaterialUpdateRunQueue.layer, JobBacklogReader.layer).pipe(
  Layer.provideMerge(jobQueueStoreLayer()),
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
