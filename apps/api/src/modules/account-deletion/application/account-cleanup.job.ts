import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer } from 'effect'
import { makeJobQueue } from '~api/lib/job-queue.js'

import { AccountCleanupJob } from '../domain/account-cleanup.model.js'
import { cleanUpAccount } from './clean-up-account.command.js'
import { AccountDeletionWriteError } from './errors.js'

const makeAccountCleanupQueue = makeJobQueue({
  name: 'account-cleanups',
  schema: AccountCleanupJob,
  maxAttempts: 10,
})

export class AccountCleanupQueue extends Context.Service<
  AccountCleanupQueue,
  Effect.Success<typeof makeAccountCleanupQueue>
>()('api/modules/account-deletion/AccountCleanupQueue') {}

export const AccountCleanupQueueLive = Layer.effect(AccountCleanupQueue, makeAccountCleanupQueue)

export const scheduleAccountCleanup = Effect.fn('AccountDeletion.scheduleAccountCleanup')(
  function* (userId: UserId) {
    const accountCleanupQueue = yield* AccountCleanupQueue

    yield* accountCleanupQueue
      .offer({ userId }, { id: `account-cleanup-${userId}` })
      .pipe(Effect.mapError(cause => new AccountDeletionWriteError({ cause })))
  },
)

export const processAccountCleanups = Effect.gen(function* () {
  const accountCleanupQueue = yield* AccountCleanupQueue

  return yield* accountCleanupQueue.process(job => cleanUpAccount(job.userId))
})
