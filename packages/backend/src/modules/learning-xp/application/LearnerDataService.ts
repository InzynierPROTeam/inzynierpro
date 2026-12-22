import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { XpRepository } from './LearningXpRepository.js'

export class XpDataService extends Context.Service<
  XpDataService,
  {
    readonly forgetAccount: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/learning-xp/XpDataService') {
  static readonly layer = Layer.effect(
    XpDataService,
    Effect.gen(function* () {
      const xpRepository = yield* XpRepository

      return XpDataService.of({
        forgetAccount: Effect.fn('XpDataService.forgetAccount')(userId =>
          xpRepository.deleteAccountXp(userId),
        ),
      })
    }),
  )
}
