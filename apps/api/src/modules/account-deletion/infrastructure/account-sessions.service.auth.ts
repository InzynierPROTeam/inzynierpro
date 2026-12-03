import { Auth } from '@inzpro/auth'
import { Effect, Layer } from 'effect'

import { AccountSessions } from '../application/account-sessions.service.js'
import { AccountSessionsRevocationError } from '../application/errors.js'

export const AccountSessionsLive = Layer.effect(
  AccountSessions,
  Effect.gen(function* () {
    const auth = yield* Auth

    return AccountSessions.of({
      revokeAll: Effect.fn('AccountSessions.revokeAll')(userId =>
        Effect.tryPromise({
          try: async () => (await auth.$context).internalAdapter.deleteUserSessions(userId),
          catch: cause => new AccountSessionsRevocationError({ cause }),
        }),
      ),
    })
  }),
)
