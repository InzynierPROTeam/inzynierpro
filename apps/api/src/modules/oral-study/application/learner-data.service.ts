import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer } from 'effect'

import type { StudyWriteError } from './errors.js'
import { OralStudyRepository } from './oral-study.repository.js'

export class OralStudyDataService extends Context.Service<
  OralStudyDataService,
  {
    readonly forgetAccount: (userId: UserId) => Effect.Effect<void, StudyWriteError>
    readonly resetPath: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, StudyWriteError>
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
