import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { StreakRepository } from './StreakRepository.js'

export class StreakDataService extends Context.Service<
  StreakDataService,
  {
    readonly forgetAccount: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/streak/StreakDataService') {
  static readonly layer = Layer.effect(
    StreakDataService,
    Effect.gen(function* () {
      const streakRepository = yield* StreakRepository

      return StreakDataService.of({
        forgetAccount: Effect.fn('StreakDataService.forgetAccount')(userId =>
          streakRepository.deleteAccountStreak(userId),
        ),
      })
    }),
  )
}
