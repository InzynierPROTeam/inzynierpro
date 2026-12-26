import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { saveKnowledgeCheckDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import type {
  KnowledgeCheckDraftContent,
  KnowledgeCheckDraftRef,
} from '../../domain/knowledge-check/KnowledgeCheck.js'
import * as KnowledgeCheckDecider from '../../domain/knowledge-check/KnowledgeCheckDecider.js'
import { KnowledgeCheckCommand } from '../../domain/knowledge-check/KnowledgeCheckDecider.js'
import { requireStoredImages } from '../DraftContent.js'
import { lockKnowledgeCheck } from '../EditedQuestions.js'
import { KnowledgeCheckRepository } from '../ports/KnowledgeCheckRepository.js'

type Input = {
  readonly actorId: UserId
  readonly target: KnowledgeCheckDraftRef
  readonly content: KnowledgeCheckDraftContent
}

export const execute = Effect.fn('LearningContent.SaveKnowledgeCheckDraftCommand.execute')(
  function* (input: Input) {
    const transaction = yield* Transaction
    const storedFiles = yield* StoredFiles
    const staffChanges = yield* StaffChanges
    const knowledgeCheckRepository = yield* KnowledgeCheckRepository

    return yield* transaction.run(
      staffChanges.perform(
        input.actorId,
        contentEditPermission,
        Effect.gen(function* () {
          const { question, check } = yield* lockKnowledgeCheck(input.target)
          yield* KnowledgeCheckDecider.decide(
            Option.some(check),
            KnowledgeCheckCommand.SaveDraft({ ...input.target, basis: question }),
          )
          yield* requireStoredImages(storedFiles, [input.content.explanation])

          const version = yield* knowledgeCheckRepository.saveDraft({
            revisionId: input.target.revisionId,
            oralRevisionId: question.currentRevisionId,
            content: input.content,
          })

          return { ...input.target, version }
        }),
        () => ({ operation: saveKnowledgeCheckDraftOperation, resourceId: input.target.checkId }),
      ),
    )
  },
)
