import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'

import { changeQuestionPaths, editContent, lockWrittenQuestion } from './content-editing.service.js'

export const setWrittenQuestionPaths = Effect.fn('LearningContent.setWrittenQuestionPaths')(
  (userId: UserId, questionId: WrittenQuestionId, pathIds: ReadonlyArray<QualificationPathId>) =>
    editContent(
      userId,
      Effect.gen(function* () {
        yield* changeQuestionPaths({
          question: yield* lockWrittenQuestion(questionId),
          actorId: userId,
          pathIds,
        })
      }),
    ),
)
