import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { SubmissionsRepository } from './SubmissionsRepository.js'

export class SubmissionsDataService extends Context.Service<
  SubmissionsDataService,
  {
    readonly forgetAccount: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/submissions/SubmissionsDataService') {
  static readonly layer = Layer.effect(
    SubmissionsDataService,
    Effect.gen(function* () {
      const submissionsRepository = yield* SubmissionsRepository

      return SubmissionsDataService.of({
        forgetAccount: Effect.fn('SubmissionsDataService.forgetAccount')(function* (userId) {
          yield* submissionsRepository.deleteExamFeedback(userId)
          yield* submissionsRepository.anonymizeAuthor(userId)
        }),
      })
    }),
  )
}
