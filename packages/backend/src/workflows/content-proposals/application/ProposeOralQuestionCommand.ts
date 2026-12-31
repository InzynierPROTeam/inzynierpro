import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { oralQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { mcpQuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import { proposeOralQuestionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import {
  CandidateConversions,
  type CandidateSelection,
} from '~backend/modules/editorial-work/public.js'
import {
  RegionalLinks,
  type NewOralRegionalLink,
  type NewOralQuestionDraft,
  OralQuestionDrafts,
} from '~backend/modules/learning-content/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as ProposalRecording from './ProposalRecording.js'

type Input = CandidateSelection & {
  readonly regionalLinks?: readonly Omit<NewOralRegionalLink, 'questionId'>[]
  readonly actorId: UserId
  readonly question: NewOralQuestionDraft
  readonly provenance: ProposalRecording.Provenance
}

export const execute = Effect.fn('ContentProposals.ProposeOralQuestionCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const oralQuestionDrafts = yield* OralQuestionDrafts

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      contentEditPermission,
      Effect.gen(function* () {
        const { actorId, question, provenance } = input
        const candidateConversions = yield* CandidateConversions

        const pathIds = yield* candidateConversions.paths(
          input,
          'oral',
          question.categoryId,
          question.pathIds,
        )

        const draft = yield* oralQuestionDrafts.create(
          actorId,
          { ...question, pathIds },
          mcpQuestionOrigin,
        )

        yield* candidateConversions.convert(input, actorId, 'oral', draft.revisionId)

        for (const link of input.regionalLinks ?? []) {
          yield* (yield* RegionalLinks).add({
            actorId,
            link: { ...link, questionId: draft.questionId },
          })
        }

        return yield* ProposalRecording.record({
          ...provenance,
          actorId,
          kind: oralQuestionRevision,
          targetId: draft.questionId,
          revisionId: draft.revisionId,
          basis: Option.none(),
          itemId: Option.none(),
          references: question.references,
        })
      }),
      result => ({ operation: proposeOralQuestionOperation, resourceId: result.targetId }),
    ),
  )
})
