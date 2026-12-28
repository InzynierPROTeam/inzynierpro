import type { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { ConnectedAppNotFound } from './IdentityApplicationErrors.js'
import { ConnectedAppRepository } from './ports/ConnectedAppRepository.js'

type Input = {
  readonly userId: UserId
  readonly clientId: OauthClientKey
}

export const execute = Effect.fn('Identity.DisconnectAppCommand.execute')(function* ({
  userId,
  clientId,
}: Input) {
  const transaction = yield* Transaction
  const connectedAppRepository = yield* ConnectedAppRepository

  if (!(yield* transaction.run(connectedAppRepository.removeGrant(userId, clientId)))) {
    return yield* new ConnectedAppNotFound()
  }
})
