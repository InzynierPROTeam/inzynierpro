import type { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'

import { scheduleAccountCleanup } from './account-cleanup.job.js'
import { AccountDeletionRepository } from './account-deletion.repository.js'
import { AccountSessions } from './account-sessions.service.js'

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
