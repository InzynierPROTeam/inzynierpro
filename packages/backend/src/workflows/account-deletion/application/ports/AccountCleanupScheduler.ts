import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type DateTime, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class AccountCleanupScheduler extends Context.Service<
  AccountCleanupScheduler,
  {
    readonly schedule: (userId: UserId) => Effect.Effect<void, InfrastructureError>
    readonly scheduleAgain: (
      userId: UserId,
      at: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/account-deletion/AccountCleanupScheduler') {}
