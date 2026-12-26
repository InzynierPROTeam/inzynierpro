import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { reapproveKnowledgeCheckOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { KnowledgeCheckRevisionRef } from '../../domain/knowledge-check/KnowledgeCheck.js'
import * as KnowledgeCheckDecider from '../../domain/knowledge-check/KnowledgeCheckDecider.js'
import { KnowledgeCheckCommand } from '../../domain/knowledge-check/KnowledgeCheckDecider.js'
import { lockKnowledgeCheck } from '../EditedQuestions.js'
import { KnowledgeCheckRepository } from '../ports/KnowledgeCheckRepository.js'

type Input = {
  readonly actorId: UserId
  readonly target: KnowledgeCheckRevisionRef
  readonly oralRevisionId: OralRevisionId
}

export const execute = Effect.fn('LearningContent.ReapproveKnowledgeCheckCommand.execute')(
  function* (input: Input) {
    const transaction = yield* Transaction
    const staffChanges = yield* StaffChanges
    const knowledgeCheckRepository = yield* KnowledgeCheckRepository

    return yield* transaction.run(
      staffChanges.perform(
        input.actorId,
        contentPublishPermission,
        Effect.gen(function* () {
          const { question, check } = yield* lockKnowledgeCheck(input.target)
          const { checkId, revisionId } = input.target
          const { oralRevisionId } = input
          yield* KnowledgeCheckDecider.decide(
            Option.some(check),
            KnowledgeCheckCommand.Reapprove({ revisionId, basis: question, oralRevisionId }),
          )

          const copy = yield* knowledgeCheckRepository.copyRevision({
            checkId,
            sourceRevisionId: revisionId,
            oralRevisionId,
            authorId: input.actorId,
          })

          yield* knowledgeCheckRepository.publishDraft({
            checkId,
            revisionId: copy.revisionId,
            oralRevisionId,
          })
        }),
        () => ({ operation: reapproveKnowledgeCheckOperation, resourceId: input.target.checkId }),
      ),
    )
  },
)
