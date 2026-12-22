import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { UserLockRepository } from './UserLockRepository.js'

export class UserLockService extends Context.Service<
  UserLockService,
  {
    readonly lockUser: (userId: UserId) => Effect.Effect<void, InfrastructureError>
    readonly lockUsersNotPendingDeletion: (
      userIds: ReadonlyArray<UserId>,
    ) => Effect.Effect<ReadonlyArray<UserId>, InfrastructureError>
  }
>()('api/modules/identity/UserLockService') {
  static readonly layer = Layer.effect(
    UserLockService,
    Effect.gen(function* () {
      const userLockRepository = yield* UserLockRepository

      return UserLockService.of({
        lockUser: Effect.fn('UserLockService.lockUser')(userId =>
          userLockRepository.lockUser(userId),
        ),
        lockUsersNotPendingDeletion: Effect.fn('UserLockService.lockUsersNotPendingDeletion')(
          userIds => userLockRepository.lockUsersNotPendingDeletion(userIds),
        ),
      })
    }),
  )
}
