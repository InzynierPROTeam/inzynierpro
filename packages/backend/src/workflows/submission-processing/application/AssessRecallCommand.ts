import type { Uuid } from '@inzpro/domain/common/id'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { assessRecallOperation } from '@inzpro/domain/modules/staff/staff-activity'
import {
  RecalledQuestionSetId,
  type RecalledQuestionPosition,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
import { recalledQuestionSetSubmission } from '@inzpro/domain/modules/submissions/submission'
import type { Assessment, WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import {
  WorkChangeRefused,
  WorkItemCommand,
  WorkItems,
} from '~backend/modules/editorial-work/public.js'
import { EditorialQuestions } from '~backend/modules/learning-content/public.js'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { SubmissionsForEditors } from '~backend/modules/submissions/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
  readonly sourceId: Uuid
  readonly position: RecalledQuestionPosition
  readonly assessment: Assessment
  readonly questionId: Option.Option<Uuid>
}

export const execute = Effect.fn('SubmissionProcessing.AssessRecallCommand.execute')(function* ({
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
  const qualificationDirectory = yield* QualificationDirectory
  const editorialQuestions = yield* EditorialQuestions

  yield* transaction.run(
    staffChanges.perform(
      actorId,
      workItemsHandlePermission,
      workItems.lock(itemId).pipe(
        Effect.flatMap(item =>
          Effect.gen(function* () {
            const [submission] = yield* submissionsForEditors.byReferences([
              { type: recalledQuestionSetSubmission, id: RecalledQuestionSetId.make(sourceId) },
            ])

            if (submission?.type !== recalledQuestionSetSubmission) {
              return yield* new WorkChangeRefused({ reason: 'unknown_recalled_question' })
            }

            const { set } = submission
            const prompt = set.items[position - 1]

            const session = (yield* qualificationDirectory.sessions).find(
              entry => entry.id === set.context.examSessionId,
            )

            if (!prompt || !session) {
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
              WorkItemCommand.AssessRecall({
                sourceId,
                position,
                assessment,
                questionId,
                recall: {
                  question: prompt.text,
                  note: Option.getOrNull(prompt.note),
                  kind: set.context.examPart,
                  examSessionId: session.id,
                  label: session.name,
                  generalChamberId: session.generalChamberId,
                  districtChamberId: Option.getOrNull(set.context.districtChamberId),
                  qualificationPathId: set.qualificationPathId,
                },
              }),
            )
          }),
        ),
      ),
      () => ({ operation: assessRecallOperation, resourceId: itemId }),
    ),
  )
})
