import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class UserLockRepository extends Context.Service<
  UserLockRepository,
  {
    readonly lockUser: (userId: UserId) => Effect.Effect<void, InfrastructureError>
    readonly lockUsersNotPendingDeletion: (
      userIds: ReadonlyArray<UserId>,
    ) => Effect.Effect<ReadonlyArray<UserId>, InfrastructureError>
  }
>()('backend/identity/UserLockRepository') {}
