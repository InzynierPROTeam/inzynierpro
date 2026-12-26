import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as DeleteAccountCommand from '../application/DeleteAccountCommand.js'

export const layer = HttpApiBuilder.group(ServerApi, 'AccountDeletion', handlers =>
  handlers.handle('DeleteAccount', () =>
    Effect.flatMap(CurrentUser, user => DeleteAccountCommand.execute(user.id)),
  ),
)
