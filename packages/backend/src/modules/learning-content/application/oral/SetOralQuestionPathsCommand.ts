import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { setOralQuestionPathsOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { lockOralQuestion } from '../EditedQuestions.js'
import { changeOralQuestionPaths } from '../QuestionPaths.js'

type Input = {
  readonly actorId: UserId
  readonly questionId: OralQuestionId
  readonly pathIds: ReadonlyArray<QualificationPathId>
}

export const execute = Effect.fn('LearningContent.SetOralQuestionPathsCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      contentEditPermission,
      Effect.gen(function* () {
        yield* changeOralQuestionPaths({
          question: yield* lockOralQuestion(input.questionId),
          actorId: input.actorId,
          pathIds: input.pathIds,
        })
      }),
      () => ({ operation: setOralQuestionPathsOperation, resourceId: input.questionId }),
    ),
  )
})
