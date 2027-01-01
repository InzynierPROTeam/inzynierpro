import { contentEditPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  oralQuestionRevision,
  type QuestionContentRevisionKind,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { proposeQuestionFixOperation } from '@inzpro/domain/modules/staff/staff-activity'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import {
  CandidateConversions,
  type CandidateSelection,
} from '~backend/modules/editorial-work/public.js'
import {
  OralQuestionDrafts,
  WrittenQuestionDrafts,
} from '~backend/modules/learning-content/public.js'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as ProposalRecording from './ProposalRecording.js'
import { QuestionFix } from './QuestionFix.js'

const writtenKind: QuestionContentRevisionKind = writtenQuestionRevision

const oralKind: QuestionContentRevisionKind = oralQuestionRevision

type Input = CandidateSelection & {
  readonly actorId: UserId
  readonly fix: QuestionFix
  readonly itemId: Option.Option<WorkItemId>
  readonly provenance: ProposalRecording.Provenance
}

export const execute = Effect.fn('ContentProposals.ProposeQuestionFixCommand.execute')(function* ({
  actorId,
  fix,
  itemId,
  provenance,
  ...selection
}: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const staffAccess = yield* StaffAccess
  const writtenQuestionDrafts = yield* WrittenQuestionDrafts
  const oralQuestionDrafts = yield* OralQuestionDrafts

  const revise = QuestionFix.$match(fix, {
    Written: ({ questionId, content }) =>
      writtenQuestionDrafts
        .revise(actorId, questionId, content)
        .pipe(Effect.map(draft => ({ ...draft, kind: writtenKind }))),
    Oral: ({ questionId, content }) =>
      oralQuestionDrafts
        .revise(actorId, questionId, content)
        .pipe(Effect.map(draft => ({ ...draft, kind: oralKind }))),
  })

  return yield* transaction.run(
    staffChanges.perform(
      actorId,
      contentEditPermission,
      Effect.gen(function* () {
        if (Option.isSome(itemId)) {
          yield* staffAccess.require(actorId, workItemsHandlePermission)
        }

        const draft = yield* revise
        yield* (yield* CandidateConversions).convert(
          selection,
          actorId,
          draft.kind === writtenQuestionRevision ? 'written' : 'oral',
          draft.revisionId,
        )

        return yield* ProposalRecording.record({
          ...provenance,
          actorId,
          kind: draft.kind,
          targetId: draft.questionId,
          revisionId: draft.revisionId,
          basis: Option.some({
            readRevisionId: fix.readRevisionId,
            currentRevisionId: draft.replacedRevisionId,
          }),
          itemId,
          references: fix.content.references,
        })
      }),
      result => ({ operation: proposeQuestionFixOperation, resourceId: result.targetId }),
    ),
  )
})
