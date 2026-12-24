import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, DateTime, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { AccountDeletionRepository } from './ports/AccountDeletionRepository.js'

export class AccountDeletion extends Context.Service<
  AccountDeletion,
  {
    readonly request: (userId: UserId) => Effect.Effect<void, InfrastructureError>
    readonly lockPending: (userId: UserId) => Effect.Effect<boolean, InfrastructureError>
    readonly deleteUser: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/identity/AccountDeletion') {
  static readonly layer = Layer.effect(
    AccountDeletion,
    Effect.gen(function* () {
      const accountDeletionRepository = yield* AccountDeletionRepository

      return AccountDeletion.of({
        request: Effect.fn('AccountDeletion.request')(function* (userId) {
          yield* accountDeletionRepository.requestDeletion(userId, yield* DateTime.now)
        }),
        lockPending: Effect.fn('AccountDeletion.lockPending')(userId =>
          accountDeletionRepository.lockAccountPendingDeletion(userId),
        ),
        deleteUser: Effect.fn('AccountDeletion.deleteUser')(userId =>
          accountDeletionRepository.deleteUser(userId),
        ),
      })
    }),
  )
}
