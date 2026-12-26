import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { UserLockRepository } from './ports/UserLockRepository.js'

export class UserLocks extends Context.Service<
  UserLocks,
  {
    readonly lockUser: (userId: UserId) => Effect.Effect<void, InfrastructureError>
    readonly lockUsersNotPendingDeletion: (
      userIds: ReadonlyArray<UserId>,
    ) => Effect.Effect<ReadonlyArray<UserId>, InfrastructureError>
  }
>()('backend/identity/UserLocks') {
  static readonly layer = Layer.effect(
    UserLocks,
    Effect.gen(function* () {
      const userLockRepository = yield* UserLockRepository

      return UserLocks.of({
        lockUser: Effect.fn('Identity.UserLocks.lockUser')(userId =>
          userLockRepository.lockUser(userId),
        ),
        lockUsersNotPendingDeletion: Effect.fn('Identity.UserLocks.lockUsersNotPendingDeletion')(
          userIds => userLockRepository.lockUsersNotPendingDeletion(userIds),
        ),
      })
    }),
  )
}
