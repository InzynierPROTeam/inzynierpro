import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { openKnowledgeCheckDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'

import type { KnowledgeCheckTarget } from '../domain/knowledge-check-draft.model.js'
import { EditorialChangeService } from './editorial-change.service.js'
import { KnowledgeCheckDraftRepository } from './knowledge-check-draft.repository.js'
import { KnowledgeCheckEditingService } from './knowledge-check-editing.service.js'
import { OralEditingService } from './oral-editing.service.js'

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
