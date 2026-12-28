import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { publishKnowledgeCheckDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as ContentValidityPolicy from '../../domain/ContentValidityPolicy.js'
import type { KnowledgeCheckDraftRef } from '../../domain/knowledge-check/KnowledgeCheck.js'
import * as KnowledgeCheckDecider from '../../domain/knowledge-check/KnowledgeCheckDecider.js'
import { KnowledgeCheckCommand } from '../../domain/knowledge-check/KnowledgeCheckDecider.js'
import {
  CompatibilityCheckPending,
  InvalidDraftContent,
} from '../../domain/LearningContentErrors.js'
import { lockKnowledgeCheck } from '../EditedQuestions.js'
import { ContentProposalRepository } from '../ports/ContentProposalRepository.js'
import { KnowledgeCheckRepository } from '../ports/KnowledgeCheckRepository.js'

type Input = {
  readonly actorId: UserId
  readonly target: KnowledgeCheckDraftRef
  readonly oralRevisionId: OralRevisionId
}

export const execute = Effect.fn('LearningContent.PublishKnowledgeCheckDraftCommand.execute')(
  function* (input: Input) {
    const transaction = yield* Transaction
    const contentProposalRepository = yield* ContentProposalRepository
    const staffChanges = yield* StaffChanges
    const knowledgeCheckRepository = yield* KnowledgeCheckRepository

    return yield* transaction.run(
      staffChanges.perform(
        input.actorId,
        contentPublishPermission,
        Effect.gen(function* () {
          const { question, check } = yield* lockKnowledgeCheck(input.target)
          const { revisionId } = input.target

          const events = yield* KnowledgeCheckDecider.decide(
            Option.some(check),
            KnowledgeCheckCommand.PublishDraft({
              ...input.target,
              basis: question,
              oralRevisionId: input.oralRevisionId,
            }),
          )

          if (yield* contentProposalRepository.awaitsCompatibilityCheck(revisionId)) {
            return yield* new CompatibilityCheckPending()
          }

          const content = yield* knowledgeCheckRepository.publishableContent(revisionId)

          if (!Option.exists(content, ContentValidityPolicy.isPublishableCheckContent)) {
            return yield* new InvalidDraftContent()
          }

          yield* knowledgeCheckRepository.publishDraft({
            checkId: input.target.checkId,
            revisionId: events.reduce(KnowledgeCheckDecider.evolve, check).currentRevisionId,
            oralRevisionId: input.oralRevisionId,
          })
        }),
        () => ({
          operation: publishKnowledgeCheckDraftOperation,
          resourceId: input.target.checkId,
        }),
      ),
    )
  },
)
