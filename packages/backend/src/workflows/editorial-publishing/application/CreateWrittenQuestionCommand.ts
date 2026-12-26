import { contentEditPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  manualQuestionOrigin,
  recalledQuestionOrigin,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { createWrittenQuestionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { WorkItemCommand, WorkItems } from '~backend/modules/editorial-work/public.js'
import {
  WrittenQuestionDrafts,
  type NewWrittenQuestionDraft,
} from '~backend/modules/learning-content/public.js'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { RecallSource } from '../domain/RecallSource.js'

type Input = {
  readonly actorId: UserId
  readonly question: NewWrittenQuestionDraft
  readonly recall: Option.Option<RecallSource>
}

export const execute = Effect.fn('EditorialPublishing.CreateWrittenQuestionCommand.execute')(
  function* ({ actorId, question, recall }: Input) {
    const transaction = yield* Transaction
    const staffChanges = yield* StaffChanges
    const workItems = yield* WorkItems
    const staffAccess = yield* StaffAccess
    const writtenQuestionDrafts = yield* WrittenQuestionDrafts

    return yield* transaction.run(
      staffChanges.perform(
        actorId,
        contentEditPermission,
        Effect.gen(function* () {
          if (Option.isSome(recall)) {
            yield* staffAccess.require(actorId, workItemsHandlePermission)
          }

          const draft = yield* writtenQuestionDrafts.create(
            actorId,
            question,
            Option.isSome(recall) ? recalledQuestionOrigin : manualQuestionOrigin,
          )

          if (Option.isSome(recall)) {
            const { itemId, sourceId, position } = recall.value
            const item = yield* workItems.lock(itemId)

            yield* workItems.apply(
              Option.some(actorId),
              item,
              WorkItemCommand.LinkDevelopedQuestion({
                sourceId,
                position,
                type: writtenQuestionRevision,
                questionId: draft.questionId,
              }),
            )
          }

          return draft
        }),
        draft => ({ operation: createWrittenQuestionOperation, resourceId: draft.questionId }),
      ),
    )
  },
)
