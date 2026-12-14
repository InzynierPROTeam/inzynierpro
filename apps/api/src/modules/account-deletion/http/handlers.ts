import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { accountWriteLimit, limitByUser } from '~api/lib/rate-limit.js'
import { failTransaction } from '~api/lib/transaction.js'

import { deleteAccount } from '../application/delete-account.command.js'
import { failAccountDeletionWrite, failAccountSessionsRevocation } from './errors.js'

export const layer = HttpApiBuilder.group(Api, 'AccountDeletion', handlers =>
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
