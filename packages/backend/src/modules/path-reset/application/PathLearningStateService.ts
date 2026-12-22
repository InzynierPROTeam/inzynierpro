import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Layer, Effect } from 'effect'
import type { MockExamWriteError } from '~backend/modules/mock-exams/application/Errors.js'
import { MockExamDataService } from '~backend/modules/mock-exams/application/LearnerDataService.js'
import { OralStudyDataService } from '~backend/modules/oral-study/application/LearnerDataService.js'
import type { QualificationProcessWriteError } from '~backend/modules/qualification-process/application/Errors.js'
import { ChecklistDataService } from '~backend/modules/qualification-process/application/LearnerDataService.js'
import type { StudyWriteError } from '~backend/modules/written-study/application/Errors.js'
import { WrittenStudyDataService } from '~backend/modules/written-study/application/LearnerDataService.js'

export class PathLearningStateService extends Context.Service<
  PathLearningStateService,
  {
    readonly deletePathLearningState: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, MockExamWriteError | StudyWriteError | QualificationProcessWriteError>
  }
>()('api/modules/path-reset/PathLearningStateService') {
  static readonly layer = Layer.effect(
    PathLearningStateService,
    Effect.gen(function* () {
      const mockExamDataService = yield* MockExamDataService
      const oralStudyDataService = yield* OralStudyDataService
      const checklistDataService = yield* ChecklistDataService
      const writtenStudyDataService = yield* WrittenStudyDataService

      const deletePathLearningState = Effect.fn('PathLearningStateService.deletePathLearningState')(
        function* (userId: UserId, pathId: QualificationPathId) {
          yield* mockExamDataService.resetPath(userId, pathId)
          yield* writtenStudyDataService.resetPath(userId, pathId)
          yield* oralStudyDataService.resetPath(userId, pathId)
          yield* checklistDataService.resetPath(userId, pathId)
        },
      )

      return PathLearningStateService.of({ deletePathLearningState })
    }),
  )
}
