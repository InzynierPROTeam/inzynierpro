import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class AccountSessions extends Context.Service<
  AccountSessions,
  {
    readonly revokeAll: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/account-deletion/AccountSessions') {}
