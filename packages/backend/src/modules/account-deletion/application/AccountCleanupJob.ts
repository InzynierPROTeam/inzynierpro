import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'

import { AccountCleanupQueue } from './AccountCleanupQueue.js'
import { cleanUpAccount } from './CleanUpAccountCommand.js'
import { AccountDeletionWriteError } from './Errors.js'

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
