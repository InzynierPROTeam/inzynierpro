import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer } from 'effect'

import type { StreakWriteError } from './errors.js'
import { StreakRepository } from './streak.repository.js'

export class StreakDataService extends Context.Service<
  StreakDataService,
  {
    readonly forgetAccount: (userId: UserId) => Effect.Effect<void, StreakWriteError>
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
