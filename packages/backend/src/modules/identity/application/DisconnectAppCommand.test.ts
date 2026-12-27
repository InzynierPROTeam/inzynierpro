import { describe, expect, it } from '@effect/vitest'
import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as DisconnectAppCommand from './DisconnectAppCommand.js'
import { ConnectedAppNotFound } from './IdentityApplicationErrors.js'
import { ConnectedAppRepository } from './ports/ConnectedAppRepository.js'

const userId = UserId.make('0190a000-0000-7000-8000-000000000001')
const clientId = OauthClientKey.make('client')

const connected = (removed: boolean) =>
  Layer.merge(
    Layer.mock(ConnectedAppRepository)({ removeGrant: () => Effect.succeed(removed) }),
    Layer.succeed(Transaction, { run: operation => operation }),
  )

describe('DisconnectAppCommand', () => {
  it.effect('removes the grant', () =>
    Effect.gen(function* () {
      expect(yield* DisconnectAppCommand.execute({ userId, clientId })).toBeUndefined()
    }).pipe(Effect.provide(connected(true))),
  )

  it.effect('refuses an application the account never connected', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(DisconnectAppCommand.execute({ userId, clientId }))).toEqual(
        new ConnectedAppNotFound(),
      )
    }).pipe(Effect.provide(connected(false))),
  )
})
