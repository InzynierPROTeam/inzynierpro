import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer } from 'effect'

import type { XpWriteError } from './errors.js'
import { XpRepository } from './learning-xp.repository.js'

export class XpDataService extends Context.Service<
  XpDataService,
  {
    readonly forgetAccount: (userId: UserId) => Effect.Effect<void, XpWriteError>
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
