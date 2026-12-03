import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Layer } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { accountWriteLimit, limitByUser } from '~api/lib/rate-limit.js'
import { failTransaction, TransactionLive } from '~api/lib/transaction.js'

import { AccountCleanupQueueLive } from '../application/account-cleanup.job.js'
import { deleteAccount } from '../application/delete-account.command.js'
import { AccountDeletionRepositoryLive } from '../infrastructure/account-deletion.repository.postgres.js'
import { AccountSessionsLive } from '../infrastructure/account-sessions.service.auth.js'
import { failAccountDeletionWrite, failAccountSessionsRevocation } from './errors.js'

export const AccountDeletionLive = HttpApiBuilder.group(Api, 'AccountDeletion', handlers =>
  handlers.handle('DeleteAccount', () =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(Effect.flatMap(CurrentUser, user => deleteAccount(user.id))),
      Effect.catchTags({
        AccountDeletionWriteError: failAccountDeletionWrite,
        AccountSessionsRevocationError: failAccountSessionsRevocation,
        TransactionError: failTransaction,
      }),
    ),
  ),
)

export const AccountDeletionRequestServices = Layer.mergeAll(
  TransactionLive,
  AccountDeletionRepositoryLive,
  AccountCleanupQueueLive,
  AccountSessionsLive,
)
