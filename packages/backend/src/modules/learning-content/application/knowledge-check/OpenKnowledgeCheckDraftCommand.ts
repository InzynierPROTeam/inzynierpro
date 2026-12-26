import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { openKnowledgeCheckDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option, Predicate } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { KnowledgeCheckTarget } from '../../domain/knowledge-check/KnowledgeCheck.js'
import * as KnowledgeCheckDecider from '../../domain/knowledge-check/KnowledgeCheckDecider.js'
import { KnowledgeCheckCommand } from '../../domain/knowledge-check/KnowledgeCheckDecider.js'
import { lockKnowledgeCheck } from '../EditedQuestions.js'
import { KnowledgeCheckRepository } from '../ports/KnowledgeCheckRepository.js'

type Input = {
  readonly actorId: UserId
  readonly target: KnowledgeCheckTarget
}

export const execute = Effect.fn('LearningContent.OpenKnowledgeCheckDraftCommand.execute')(
  function* (input: Input) {
    const transaction = yield* Transaction
    const staffChanges = yield* StaffChanges
    const knowledgeCheckRepository = yield* KnowledgeCheckRepository

    return yield* transaction.run(
      staffChanges.perform(
        input.actorId,
        contentEditPermission,
        Effect.gen(function* () {
          const { question, check } = yield* lockKnowledgeCheck(input.target)

          const [event] = yield* KnowledgeCheckDecider.decide(
            Option.some(check),
            KnowledgeCheckCommand.OpenDraft({ check, basis: question }),
          )

          if (Predicate.isTagged('DraftResumed')(event)) {
            return { ...input.target, ...event.draft }
          }

          const draft = yield* knowledgeCheckRepository.copyRevision({
            checkId: input.target.checkId,
            sourceRevisionId: event.sourceRevisionId,
            oralRevisionId: event.oralRevisionId,
            authorId: input.actorId,
          })

          return { ...input.target, ...draft }
        }),
        () => ({ operation: openKnowledgeCheckDraftOperation, resourceId: input.target.checkId }),
      ),
    )
  },
)
