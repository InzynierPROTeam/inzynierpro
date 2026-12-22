import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'
import { commands } from '~backend/layers.js'
import { processAccountCleanups } from '~backend/modules/account-deletion/application/AccountCleanupJob.js'
import { AccountCleanupQueue } from '~backend/modules/account-deletion/application/AccountCleanupQueue.js'
import { cleanUpAccount } from '~backend/modules/account-deletion/application/CleanUpAccountCommand.js'
import { testDatabaseLayer } from '~backend/testing/DatabaseLayer.js'
import { makeTestStoreLayer } from '~backend/testing/legacy/JobQueue.js'
import { userReferencingRowCounts } from '~backend/testing/legacy/sql/DatabaseCatalogue.js'

const cleanupServices = commands

export const cleanUpFixtureAccount = (userId: UserId) =>
  Effect.runPromise(
    cleanUpAccount(userId).pipe(
      Effect.provide(cleanupServices.pipe(Layer.provide(testDatabaseLayer))),
      Effect.scoped,
    ),
  )

export const withAccountCleanupWorker = <A>(run: () => Promise<A>) =>
  Effect.runPromise(
    Effect.gen(function* () {
      yield* Effect.forkScoped(processAccountCleanups)

      return yield* Effect.promise(run)
    }).pipe(
      Effect.provide(
        Layer.mergeAll(cleanupServices, AccountCleanupQueue.layer).pipe(
          Layer.provideMerge(makeTestStoreLayer()),
        ),
      ),
      Effect.scoped,
    ),
  )

export const rowsReferencingUser = (userId: UserId) =>
  Effect.runPromise(
    userReferencingRowCounts(userId).pipe(Effect.provide(testDatabaseLayer), Effect.scoped),
  )
