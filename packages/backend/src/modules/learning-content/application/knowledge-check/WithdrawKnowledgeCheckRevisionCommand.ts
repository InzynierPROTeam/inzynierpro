import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { withdrawKnowledgeCheckRevisionOperation } from '@inzpro/domain/modules/staff/staff-activity'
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
  readonly reason: string
}

export const execute = Effect.fn('LearningContent.WithdrawKnowledgeCheckRevisionCommand.execute')(
  function* (input: Input) {
    const transaction = yield* Transaction
    const staffChanges = yield* StaffChanges
    const knowledgeCheckRepository = yield* KnowledgeCheckRepository

    return yield* transaction.run(
      staffChanges.perform(
        input.actorId,
        contentPublishPermission,
        Effect.gen(function* () {
          const { check } = yield* lockKnowledgeCheck(input.target)
          const withdrawal = { revisionId: input.target.revisionId, reason: input.reason }
          yield* KnowledgeCheckDecider.decide(
            Option.some(check),
            KnowledgeCheckCommand.Withdraw({
              ...withdrawal,
              revision: yield* knowledgeCheckRepository.revisionPublication(
                input.target.checkId,
                input.target.revisionId,
              ),
            }),
          )
          yield* knowledgeCheckRepository.withdrawRevision(withdrawal)
        }),
        () => ({
          operation: withdrawKnowledgeCheckRevisionOperation,
          resourceId: input.target.checkId,
        }),
      ),
    )
  },
)
