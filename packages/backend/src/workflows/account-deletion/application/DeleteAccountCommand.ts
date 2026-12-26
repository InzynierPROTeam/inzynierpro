import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { AccountDeletion, AccountSessions } from '~backend/modules/identity/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { AccountCleanupScheduler } from './ports/AccountCleanupScheduler.js'

export const execute = Effect.fn('AccountDeletion.DeleteAccountCommand.execute')(function* (
  userId: UserId,
) {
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
  yield* endSessionsStartedWhileTheRequestWasSaved.pipe(
    Effect.catch(error =>
      Effect.logError('Could not end sessions after saving an account deletion').pipe(
        Effect.annotateLogs({ 'error.type': error.service, 'user.id': userId }),
      ),
    ),
  )
})
