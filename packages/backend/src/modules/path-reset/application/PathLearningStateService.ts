import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Layer, Effect } from 'effect'
import { MockExamAccountData } from '~backend/modules/mock-exams/public.js'
import { OralStudyDataService } from '~backend/modules/oral-study/application/LearnerDataService.js'
import { ChecklistDataService } from '~backend/modules/qualification-process/application/LearnerDataService.js'
import { WrittenStudyAccountData } from '~backend/modules/written-study/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class PathLearningStateService extends Context.Service<
  PathLearningStateService,
  {
    readonly deletePathLearningState: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/path-reset/PathLearningStateService') {
  static readonly layer = Layer.effect(
    PathLearningStateService,
    Effect.gen(function* () {
      const mockExamAccountData = yield* MockExamAccountData
      const oralStudyDataService = yield* OralStudyDataService
      const checklistDataService = yield* ChecklistDataService
      const writtenStudyAccountData = yield* WrittenStudyAccountData

      const deletePathLearningState = Effect.fn('PathLearningStateService.deletePathLearningState')(
        function* (userId: UserId, pathId: QualificationPathId) {
          yield* mockExamAccountData.resetPath(userId, pathId)
          yield* writtenStudyAccountData.resetPath(userId, pathId)
          yield* oralStudyDataService.resetPath(userId, pathId)
          yield* checklistDataService.resetPath(userId, pathId)
        },
      )

      return PathLearningStateService.of({ deletePathLearningState })
    }),
  )
}
