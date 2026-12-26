import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { LoginSessionRepository } from './ports/LoginSessionRepository.js'

export class AccountSessions extends Context.Service<
  AccountSessions,
  {
    readonly revokeAll: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/identity/AccountSessions') {
  static readonly layer = Layer.effect(
    AccountSessions,
    Effect.gen(function* () {
      const loginSessionRepository = yield* LoginSessionRepository

      return AccountSessions.of({
        revokeAll: Effect.fn('Identity.AccountSessions.revokeAll')(userId =>
          loginSessionRepository.revokeAll(userId),
        ),
      })
    }),
  )
}
