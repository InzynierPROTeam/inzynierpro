import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { accountWriteLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'
import { failTransaction } from '~backend/database/Transaction.js'

import { deleteAccount } from '../application/DeleteAccountCommand.js'
import { failAccountDeletionWrite, failAccountSessionsRevocation } from './Errors.js'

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
