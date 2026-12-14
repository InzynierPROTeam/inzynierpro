import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { setWrittenQuestionPathsOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import { changeContent } from './content-editing.transaction.js'
import { WrittenEditingService } from './written-editing.service.js'

export const setWrittenQuestionPaths = Effect.fn('LearningContent.setWrittenQuestionPaths')(
  (userId: UserId, questionId: WrittenQuestionId, pathIds: ReadonlyArray<QualificationPathId>) =>
    changeContent(
      userId,
      contentEditPermission,
      setWrittenQuestionPathsOperation,
      () => questionId,
      Effect.gen(function* () {
        const writtenEditingService = yield* WrittenEditingService

        yield* writtenEditingService.changeWrittenQuestionPaths({
          question: yield* writtenEditingService.lockWrittenQuestion(questionId),
          actorId: userId,
          pathIds,
        })
      }),
    ),
)
