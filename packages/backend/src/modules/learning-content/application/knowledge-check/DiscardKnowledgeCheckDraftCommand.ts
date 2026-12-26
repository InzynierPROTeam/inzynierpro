import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { discardKnowledgeCheckDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { KnowledgeCheckDraftRef } from '../../domain/knowledge-check/KnowledgeCheck.js'
import * as KnowledgeCheckDecider from '../../domain/knowledge-check/KnowledgeCheckDecider.js'
import { KnowledgeCheckCommand } from '../../domain/knowledge-check/KnowledgeCheckDecider.js'
import { lockKnowledgeCheck } from '../EditedQuestions.js'
import { KnowledgeCheckRepository } from '../ports/KnowledgeCheckRepository.js'

type Input = {
  readonly actorId: UserId
  readonly target: KnowledgeCheckDraftRef
}

export const execute = Effect.fn('LearningContent.DiscardKnowledgeCheckDraftCommand.execute')(
  function* (input: Input) {
    const transaction = yield* Transaction
    const staffChanges = yield* StaffChanges
    const knowledgeCheckRepository = yield* KnowledgeCheckRepository

    return yield* transaction.run(
      staffChanges.perform(
        input.actorId,
        contentEditPermission,
        Effect.gen(function* () {
          const { check } = yield* lockKnowledgeCheck(input.target)
          yield* KnowledgeCheckDecider.decide(
            Option.some(check),
            KnowledgeCheckCommand.DiscardDraft(input.target),
          )

          if (check.published) {
            yield* knowledgeCheckRepository.discardDraft(input.target.revisionId)
          } else {
            yield* knowledgeCheckRepository.removeCheck(input.target.checkId)
          }

          return { checkRemoved: !check.published }
        }),
        () => ({
          operation: discardKnowledgeCheckDraftOperation,
          resourceId: input.target.checkId,
        }),
      ),
    )
  },
)
