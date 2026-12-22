import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { OralStudyRepository } from './OralStudyRepository.js'

export class OralStudyDataService extends Context.Service<
  OralStudyDataService,
  {
    readonly forgetAccount: (userId: UserId) => Effect.Effect<void, InfrastructureError>
    readonly resetPath: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/oral-study/OralStudyDataService') {
  static readonly layer = Layer.effect(
    OralStudyDataService,
    Effect.gen(function* () {
      const oralStudyRepository = yield* OralStudyRepository

      return OralStudyDataService.of({
        forgetAccount: Effect.fn('OralStudyDataService.forgetAccount')(userId =>
          oralStudyRepository.deleteNotesAndFavorites(userId),
        ),
        resetPath: Effect.fn('OralStudyDataService.resetPath')((userId, pathId) =>
          oralStudyRepository.resetPath(userId, pathId),
        ),
      })
    }),
  )
}
