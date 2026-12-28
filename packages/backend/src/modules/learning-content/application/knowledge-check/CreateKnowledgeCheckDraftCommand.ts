import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { manualQuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import { createKnowledgeCheckOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { KnowledgeCheckDraftContent } from '../../domain/knowledge-check/KnowledgeCheck.js'
import { KnowledgeCheckDrafts } from './KnowledgeCheckDrafts.js'

type Input = {
  readonly actorId: UserId
  readonly questionId: OralQuestionId
  readonly content: KnowledgeCheckDraftContent
}

export const execute = Effect.fn('LearningContent.CreateKnowledgeCheckDraftCommand.execute')(
  function* (input: Input) {
    const transaction = yield* Transaction
    const staffChanges = yield* StaffChanges
    const knowledgeCheckDrafts = yield* KnowledgeCheckDrafts

    return yield* transaction.run(
      staffChanges.perform(
        input.actorId,
        contentEditPermission,
        knowledgeCheckDrafts.create(
          input.actorId,
          input.questionId,
          input.content,
          manualQuestionOrigin,
        ),
        result => ({ operation: createKnowledgeCheckOperation, resourceId: result.checkId }),
      ),
    )
  },
)
