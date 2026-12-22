import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type DateTime, type Effect } from 'effect'

import type { AccountDeletionWriteError } from './errors.js'

export class AccountDeletionRepository extends Context.Service<
  AccountDeletionRepository,
  {
    readonly requestDeletion: (
      userId: UserId,
      requestedAt: DateTime.Utc,
    ) => Effect.Effect<void, AccountDeletionWriteError>
    readonly lockAccountPendingDeletion: (
      userId: UserId,
    ) => Effect.Effect<boolean, AccountDeletionWriteError>
    readonly deleteUser: (userId: UserId) => Effect.Effect<void, AccountDeletionWriteError>
  }
>()('api/modules/account-deletion/AccountDeletionRepository') {}
