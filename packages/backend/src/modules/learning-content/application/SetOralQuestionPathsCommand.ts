import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { setOralQuestionPathsOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import { EditorialChangeService } from './EditorialChangeService.js'
import { OralEditingService } from './OralEditingService.js'

export const setOralQuestionPaths = Effect.fn('LearningContent.setOralQuestionPaths')(function* (
  userId: UserId,
  questionId: OralQuestionId,
  pathIds: ReadonlyArray<QualificationPathId>,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeContent(
      userId,
      contentEditPermission,
      setOralQuestionPathsOperation,
      () => questionId,
      Effect.gen(function* () {
        const oralEditingService = yield* OralEditingService

        yield* oralEditingService.changeOralQuestionPaths({
          question: yield* oralEditingService.lockOralQuestion(questionId),
          actorId: userId,
          pathIds,
        })
      }),
    ),
  )
})
