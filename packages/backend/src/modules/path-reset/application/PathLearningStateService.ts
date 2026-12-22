import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Layer, Effect } from 'effect'
import type { MockExamWriteError } from '~api/modules/mock-exams/application/errors.js'
import { MockExamDataService } from '~api/modules/mock-exams/application/learner-data.service.js'
import { OralStudyDataService } from '~api/modules/oral-study/application/learner-data.service.js'
import type { QualificationProcessWriteError } from '~api/modules/qualification-process/application/errors.js'
import { ChecklistDataService } from '~api/modules/qualification-process/application/learner-data.service.js'
import type { StudyWriteError } from '~api/modules/written-study/application/errors.js'
import { WrittenStudyDataService } from '~api/modules/written-study/application/learner-data.service.js'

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
