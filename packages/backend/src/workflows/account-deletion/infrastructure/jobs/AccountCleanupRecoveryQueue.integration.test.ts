import { expect } from '@effect/vitest'
import { DateTime, Effect, Layer } from 'effect'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'
import { jobQueueStoreLayer } from '~backend/runtime/jobs/JobQueue.js'
import { BusinessClock } from '~backend/testing/BusinessClock.js'
import { isKeptAfterFailure } from '~backend/testing/JobRetries.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { onOwnServer } from '~backend/testing/OwnServer.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as AccountCleanupRecoveryQueue from './AccountCleanupRecoveryQueue.js'

const queueing = Layer.mergeAll(AccountCleanupRecoveryQueue.layer, JobBacklogReader.layer).pipe(
  Layer.provideMerge(jobQueueStoreLayer({ pollInterval: '50 millis' })),
)

integration('AccountCleanupRecoveryQueue', shared => {
  shared.layer(onTestDatabase(queueing))(it => {
    it.effect('offers one recovery for a day in Warsaw', () =>
      Effect.gen(function* () {
        const jobBacklogReader = yield* JobBacklogReader

        const { name } = yield* AccountCleanupRecoveryQueue.AccountCleanupRecoveryQueue

        const isOffered = (day: string) =>
          jobBacklogReader.isPending({ queue: name, id: `account-cleanup-recovery-${day}` })

        const businessClock = yield* BusinessClock

        yield* businessClock.set(DateTime.makeUnsafe('2030-05-01T22:30:00.000Z'))
        yield* AccountCleanupRecoveryQueue.offerTodaysRecovery
        yield* AccountCleanupRecoveryQueue.offerTodaysRecovery

        expect(yield* isOffered('2030-05-02')).toBe(true)
        expect(yield* isOffered('2030-05-01')).toBe(false)
      }),
    )
  })
})

integration('a failed job of the cleanup recovery', it => {
  it.effect('is kept for another attempt', () =>
    Effect.gen(function* () {
      const accountCleanupRecoveryQueue =
        yield* AccountCleanupRecoveryQueue.AccountCleanupRecoveryQueue

      expect(yield* isKeptAfterFailure(accountCleanupRecoveryQueue, {})).toBe(true)
    }).pipe(Effect.provide(onOwnServer('retry_recoveries', queueing))),
  )
})
