import { expect } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect, Layer, Ref, Schedule } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'
import { jobQueueStoreLayer } from '~backend/runtime/jobs/JobQueue.js'
import { isKeptAfterFailure } from '~backend/testing/JobRetries.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { onOwnServer } from '~backend/testing/OwnServer.js'
import { integration } from '~backend/testing/SharedApi.js'

import { AccountCleanupScheduler } from '../../application/ports/AccountCleanupScheduler.js'
import * as AccountCleanupQueue from './AccountCleanupQueue.js'

const pollInterval = '50 millis'

const queueing = Layer.mergeAll(AccountCleanupQueue.layer, JobBacklogReader.layer).pipe(
  Layer.provideMerge(jobQueueStoreLayer({ pollInterval })),
)

integration('AccountCleanupQueue', shared => {
  shared.layer(Layer.mergeAll(onTestDatabase(queueing), SecureRandom.layerWebCrypto))(it => {
    it.effect('hands over one job per account, however often it is scheduled', () =>
      Effect.gen(function* () {
        const accountCleanupScheduler = yield* AccountCleanupScheduler
        const accountCleanupQueue = yield* AccountCleanupQueue.AccountCleanupQueue
        const jobBacklogReader = yield* JobBacklogReader
        const secureRandom = yield* SecureRandom.SecureRandom
        const userId = UserId.make(yield* secureRandom.uuidV7())
        const job = { queue: accountCleanupQueue.name, id: `account-cleanup-${userId}` }
        const taken = yield* Ref.make<ReadonlyArray<UserId>>([])

        yield* accountCleanupScheduler.schedule(userId)
        yield* accountCleanupScheduler.schedule(userId)

        expect(yield* jobBacklogReader.isPending(job)).toBe(true)

        yield* Effect.forkScoped(
          accountCleanupQueue.process(delivered =>
            delivered.userId === userId
              ? Ref.update(taken, users => [...users, delivered.userId])
              : Effect.void,
          ),
        )

        yield* jobBacklogReader.isPending(job).pipe(
          Effect.filterOrFail(pending => !pending),
          Effect.retry(Schedule.spaced(pollInterval)),
        )

        expect(yield* Ref.get(taken)).toEqual([userId])
      }),
    )

    it.effect('offers a cleanup again under the day of its recovery, once a day', () =>
      Effect.gen(function* () {
        const accountCleanupScheduler = yield* AccountCleanupScheduler
        const accountCleanupQueue = yield* AccountCleanupQueue.AccountCleanupQueue
        const jobBacklogReader = yield* JobBacklogReader
        const secureRandom = yield* SecureRandom.SecureRandom
        const userId = UserId.make(yield* secureRandom.uuidV7())

        const isOffered = (id: string) =>
          jobBacklogReader.isPending({ queue: accountCleanupQueue.name, id })

        yield* accountCleanupScheduler.scheduleAgain(
          userId,
          DateTime.makeUnsafe('2030-05-01T22:30:00.000Z'),
        )

        expect(yield* isOffered(`account-cleanup-${userId}-2030-05-02`)).toBe(true)
        expect(yield* isOffered(`account-cleanup-${userId}`)).toBe(false)
      }),
    )
  })
})

integration('a failed job of the account cleanups', it => {
  it.effect('is kept for another attempt', () =>
    Effect.gen(function* () {
      const accountCleanupQueue = yield* AccountCleanupQueue.AccountCleanupQueue
      const userId = UserId.make('0198a000-0000-7000-8000-0000000000c1')

      expect(yield* isKeptAfterFailure(accountCleanupQueue, { userId })).toBe(true)
    }).pipe(Effect.provide(onOwnServer('retry_cleanups', queueing))),
  )
})
