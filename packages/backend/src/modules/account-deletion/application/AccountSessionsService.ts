import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect } from 'effect'

import type { AccountSessionsRevocationError } from './errors.js'

export class AccountSessions extends Context.Service<
  AccountSessions,
  {
    readonly revokeAll: (userId: UserId) => Effect.Effect<void, AccountSessionsRevocationError>
  }
>()('api/modules/account-deletion/AccountSessions') {}
