import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { knowledgeCheckRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { mcpQuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import { proposeKnowledgeCheckOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import {
  type KnowledgeCheckDraftContent,
  KnowledgeCheckDrafts,
} from '~backend/modules/learning-content/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as ProposalRecording from './ProposalRecording.js'

type Input = {
  readonly actorId: UserId
  readonly questionId: OralQuestionId
  readonly readRevisionId: OralRevisionId
  readonly content: KnowledgeCheckDraftContent
  readonly provenance: ProposalRecording.Provenance
}

export const execute = Effect.fn('ContentProposals.ProposeKnowledgeCheckCommand.execute')(
  function* (input: Input) {
    const transaction = yield* Transaction
    const staffChanges = yield* StaffChanges
    const knowledgeCheckDrafts = yield* KnowledgeCheckDrafts

    return yield* transaction.run(
      staffChanges.perform(
        input.actorId,
        contentEditPermission,
        Effect.gen(function* () {
          const { actorId, questionId, readRevisionId, content, provenance } = input

          const draft = yield* knowledgeCheckDrafts.create(
            actorId,
            questionId,
            content,
            mcpQuestionOrigin,
          )

          return yield* ProposalRecording.record({
            ...provenance,
            actorId,
            kind: knowledgeCheckRevision,
            targetId: draft.checkId,
            revisionId: draft.revisionId,
            basis: Option.some({ readRevisionId, currentRevisionId: draft.oralRevisionId }),
            itemId: Option.none(),
            references: [],
          })
        }),
        result => ({ operation: proposeKnowledgeCheckOperation, resourceId: result.targetId }),
      ),
    )
  },
)
