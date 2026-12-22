import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { accountWriteLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { deleteAccount } from '../application/DeleteAccountCommand.js'

export const layer = HttpApiBuilder.group(ServerApi, 'AccountDeletion', handlers =>
  handlers.handle('DeleteAccount', () =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(Effect.flatMap(CurrentUser, user => deleteAccount(user.id))),
    ),
  ),
)
