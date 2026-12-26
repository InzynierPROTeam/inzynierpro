import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { setWrittenQuestionPathsOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { lockWrittenQuestion } from '../EditedQuestions.js'
import { changeWrittenQuestionPaths } from '../QuestionPaths.js'

type Input = {
  readonly actorId: UserId
  readonly questionId: WrittenQuestionId
  readonly pathIds: ReadonlyArray<QualificationPathId>
}

export const execute = Effect.fn('LearningContent.SetWrittenQuestionPathsCommand.execute')(
  function* (input: Input) {
    const transaction = yield* Transaction
    const staffChanges = yield* StaffChanges

    return yield* transaction.run(
      staffChanges.perform(
        input.actorId,
        contentEditPermission,
        Effect.gen(function* () {
          yield* changeWrittenQuestionPaths({
            question: yield* lockWrittenQuestion(input.questionId),
            actorId: input.actorId,
            pathIds: input.pathIds,
          })
        }),
        () => ({ operation: setWrittenQuestionPathsOperation, resourceId: input.questionId }),
      ),
    )
  },
)
