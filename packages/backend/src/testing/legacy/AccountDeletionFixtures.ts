import { databaseLayerFromConfig } from '@inzpro/db'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'
import { commands } from '~api/layers.js'
import { processAccountCleanups } from '~api/modules/account-deletion/application/account-cleanup.job.js'
import { AccountCleanupQueue } from '~api/modules/account-deletion/application/account-cleanup.queue.js'
import { cleanUpAccount } from '~api/modules/account-deletion/application/clean-up-account.command.js'
import { makeTestStoreLayer } from '~api/test/job-queue.js'
import { userReferencingRowCounts } from '~api/test/sql/database-catalogue.js'

const cleanupServices = commands

export const cleanUpFixtureAccount = (userId: UserId) =>
  Effect.runPromise(
    cleanUpAccount(userId).pipe(
      Effect.provide(cleanupServices.pipe(Layer.provide(databaseLayerFromConfig))),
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
    userReferencingRowCounts(userId).pipe(Effect.provide(databaseLayerFromConfig), Effect.scoped),
  )
