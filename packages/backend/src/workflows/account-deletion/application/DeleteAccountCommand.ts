import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { AccountDeletion, AccountSessions } from '~backend/modules/identity/public.js'

import { AccountCleanupScheduler } from './ports/AccountCleanupScheduler.js'

export const execute = Effect.fn('DeleteAccountCommand.execute')(function* (userId: UserId) {
  const transaction = yield* Transaction
  const accountDeletion = yield* AccountDeletion
  const accountSessions = yield* AccountSessions
  const accountCleanupScheduler = yield* AccountCleanupScheduler
  const endEverySession = accountSessions.revokeAll(userId)
  const endSessionsStartedWhileTheRequestWasSaved = endEverySession

  yield* endEverySession
  yield* transaction.run(
    Effect.gen(function* () {
      yield* accountDeletion.request(userId)
      yield* accountCleanupScheduler.schedule(userId)
    }),
  )
  yield* endSessionsStartedWhileTheRequestWasSaved
})
