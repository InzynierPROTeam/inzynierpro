import type { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import { scheduleAccountCleanup } from './AccountCleanupJob.js'
import { AccountDeletionRepository } from './AccountDeletionRepository.js'
import { AccountSessions } from './AccountSessionsService.js'

export const deleteAccount = Effect.fn('AccountDeletion.deleteAccount')(function* (userId: UserId) {
  const transaction = yield* Transaction
  const accountDeletionRepository = yield* AccountDeletionRepository
  const accountSessions = yield* AccountSessions

  yield* transaction.run(
    Effect.gen(function* () {
      yield* accountDeletionRepository.requestDeletion(userId, yield* DateTime.now)
      yield* scheduleAccountCleanup(userId)
      yield* accountSessions.revokeAll(userId)
    }),
  )
})
