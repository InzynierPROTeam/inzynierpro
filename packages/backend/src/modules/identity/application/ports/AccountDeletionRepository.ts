import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type DateTime, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class AccountDeletionRepository extends Context.Service<
  AccountDeletionRepository,
  {
    readonly requestDeletion: (
      userId: UserId,
      requestedAt: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
    readonly lockAccountPendingDeletion: (
      userId: UserId,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly deleteUser: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/identity/AccountDeletionRepository') {}
