import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { openKnowledgeCheckDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import type { KnowledgeCheckTarget } from '../domain/KnowledgeCheckDraftModel.js'
import { EditorialChangeService } from './EditorialChangeService.js'
import { KnowledgeCheckDraftRepository } from './KnowledgeCheckDraftRepository.js'
import { KnowledgeCheckEditingService } from './KnowledgeCheckEditingService.js'
import { OralEditingService } from './OralEditingService.js'

export const openKnowledgeCheckDraft = Effect.fn('LearningContent.openKnowledgeCheckDraft')(
  function* (userId: UserId, target: KnowledgeCheckTarget) {
    const transaction = yield* Transaction
    const editorialChangeService = yield* EditorialChangeService

    return yield* transaction.run(
      editorialChangeService.changeContent(
        userId,
        contentEditPermission,
        openKnowledgeCheckDraftOperation,
        () => target.checkId,
        Effect.gen(function* () {
          const oralEditingService = yield* OralEditingService
          const knowledgeCheckEditingService = yield* KnowledgeCheckEditingService

          const knowledgeCheckDraftRepository = yield* KnowledgeCheckDraftRepository
          const question = yield* oralEditingService.lockOralQuestion(target.questionId)
          const check = yield* knowledgeCheckEditingService.lockKnowledgeCheck(target)

          if (Option.isSome(check.draft)) {
            return { ...target, ...check.draft.value }
          }

          const draft = yield* knowledgeCheckDraftRepository.copyRevision({
            checkId: target.checkId,
            sourceRevisionId: check.currentRevisionId,
            oralRevisionId: question.currentRevisionId,
            authorId: userId,
          })

          return { ...target, ...draft }
        }),
      ),
    )
  },
)
