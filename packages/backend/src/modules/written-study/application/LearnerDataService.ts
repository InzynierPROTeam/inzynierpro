import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { StudyRepository } from './StudyRepository.js'

export class WrittenStudyDataService extends Context.Service<
  WrittenStudyDataService,
  {
    readonly forgetAccount: (userId: UserId) => Effect.Effect<void, InfrastructureError>
    readonly resetPath: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/written-study/WrittenStudyDataService') {
  static readonly layer = Layer.effect(
    WrittenStudyDataService,
    Effect.gen(function* () {
      const studyRepository = yield* StudyRepository

      return WrittenStudyDataService.of({
        forgetAccount: Effect.fn('WrittenStudyDataService.forgetAccount')(userId =>
          studyRepository.deleteNotesAndFavorites(userId),
        ),
        resetPath: Effect.fn('WrittenStudyDataService.resetPath')((userId, pathId) =>
          studyRepository.resetPath(userId, pathId),
        ),
      })
    }),
  )
}
