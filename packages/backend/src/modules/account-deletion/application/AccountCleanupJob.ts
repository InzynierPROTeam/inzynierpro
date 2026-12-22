import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'

import { AccountCleanupQueue } from './account-cleanup.queue.js'
import { cleanUpAccount } from './clean-up-account.command.js'
import { AccountDeletionWriteError } from './errors.js'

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
