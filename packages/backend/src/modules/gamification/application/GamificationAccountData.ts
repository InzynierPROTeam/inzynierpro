import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { StreakRepository } from './ports/StreakRepository.js'
import { XpLedgerRepository } from './ports/XpLedgerRepository.js'

export class GamificationAccountData extends Context.Service<
  GamificationAccountData,
  {
    readonly forgetAccount: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/gamification/GamificationAccountData') {
  static readonly layer = Layer.effect(
    GamificationAccountData,
    Effect.gen(function* () {
      const xpLedgerRepository = yield* XpLedgerRepository
      const streakRepository = yield* StreakRepository

      return GamificationAccountData.of({
        forgetAccount: Effect.fn('Gamification.GamificationAccountData.forgetAccount')(
          function* (userId) {
            yield* xpLedgerRepository.deleteAccount(userId)
            yield* streakRepository.deleteAccount(userId)
          },
        ),
      })
    }),
  )
}
