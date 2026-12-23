import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class AccountCleanupScheduler extends Context.Service<
  AccountCleanupScheduler,
  {
    readonly schedule: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/account-deletion/AccountCleanupScheduler') {}
