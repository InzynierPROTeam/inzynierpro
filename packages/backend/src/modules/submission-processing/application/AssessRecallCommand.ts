import type { Uuid } from '@inzpro/domain/common/id'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { assessRecallOperation } from '@inzpro/domain/modules/staff/staff-activity'
import type { RecalledQuestionPosition } from '@inzpro/domain/modules/submissions/recalled-question-set'
import type { Assessment, WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import {
  WorkChangeRefused,
  WorkItemCommand,
  WorkItems,
} from '~backend/modules/editorial-work/public.js'
import { EditorialQuestions } from '~backend/modules/learning-content/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { SubmissionsForEditors } from '~backend/modules/submissions/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
  readonly sourceId: Uuid
  readonly position: RecalledQuestionPosition
  readonly assessment: Assessment
  readonly questionId: Option.Option<Uuid>
}

export const execute = Effect.fn('AssessRecallCommand.execute')(function* ({
  actorId,
  itemId,
  sourceId,
  position,
  assessment,
  questionId,
}: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const workItems = yield* WorkItems
  const submissionsForEditors = yield* SubmissionsForEditors
  const editorialQuestions = yield* EditorialQuestions

  yield* transaction.run(
    staffChanges.perform(
      actorId,
      workItemsHandlePermission,
      workItems.lock(itemId).pipe(
        Effect.flatMap(item =>
          Effect.gen(function* () {
            if (!(yield* submissionsForEditors.hasRecalledQuestion(sourceId, position))) {
              return yield* new WorkChangeRefused({ reason: 'unknown_recalled_question' })
            }

            if (Option.isSome(questionId)) {
              const previews = yield* editorialQuestions.previews([], [questionId.value])

              if (!previews.some(preview => preview.current)) {
                return yield* new WorkChangeRefused({ reason: 'unknown_question' })
              }
            }

            yield* workItems.apply(
              Option.some(actorId),
              item,
              WorkItemCommand.AssessRecall({ sourceId, position, assessment, questionId }),
            )
          }),
        ),
      ),
      () => ({ operation: assessRecallOperation, resourceId: itemId }),
    ),
  )
}, InfrastructureError.wrap('AssessRecallCommand'))
