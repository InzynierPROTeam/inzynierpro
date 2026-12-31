import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { mcpQuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import { proposeWrittenQuestionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import {
  CandidateConversions,
  type CandidateSelection,
} from '~backend/modules/editorial-work/public.js'
import {
  type NewWrittenQuestionDraft,
  WrittenQuestionDrafts,
} from '~backend/modules/learning-content/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as ProposalRecording from './ProposalRecording.js'

type Input = CandidateSelection & {
  readonly actorId: UserId
  readonly question: NewWrittenQuestionDraft
  readonly provenance: ProposalRecording.Provenance
}

export const execute = Effect.fn('ContentProposals.ProposeWrittenQuestionCommand.execute')(
  function* (input: Input) {
    const transaction = yield* Transaction
    const staffChanges = yield* StaffChanges
    const writtenQuestionDrafts = yield* WrittenQuestionDrafts

    return yield* transaction.run(
      staffChanges.perform(
        input.actorId,
        contentEditPermission,
        Effect.gen(function* () {
          const { actorId, question, provenance } = input
          const candidateConversions = yield* CandidateConversions

          const pathIds = yield* candidateConversions.paths(
            input,
            'written',
            question.documentId,
            question.pathIds,
          )

          const draft = yield* writtenQuestionDrafts.create(
            actorId,
            { ...question, pathIds },
            mcpQuestionOrigin,
          )

          yield* candidateConversions.convert(input, actorId, 'written', draft.revisionId)

          return yield* ProposalRecording.record({
            ...provenance,
            actorId,
            kind: writtenQuestionRevision,
            targetId: draft.questionId,
            revisionId: draft.revisionId,
            basis: Option.none(),
            itemId: Option.none(),
            references: question.references,
          })
        }),
        result => ({ operation: proposeWrittenQuestionOperation, resourceId: result.targetId }),
      ),
    )
  },
)
