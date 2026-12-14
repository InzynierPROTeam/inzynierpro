import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer } from 'effect'

import type { UserLockError } from './errors.js'
import { UserLockRepository } from './user-lock.repository.js'

export class UserLockService extends Context.Service<
  UserLockService,
  {
    readonly lockUser: (userId: UserId) => Effect.Effect<void, UserLockError>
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
      })
    }),
  )
}
