import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { discardKnowledgeCheckDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'

import type { KnowledgeCheckDraftRef } from '../domain/knowledge-check-draft.model.js'
import { EditorialChangeService } from './editorial-change.service.js'
import { KnowledgeCheckDraftRepository } from './knowledge-check-draft.repository.js'
import { KnowledgeCheckEditingService } from './knowledge-check-editing.service.js'
import { OralEditingService } from './oral-editing.service.js'

export const discardKnowledgeCheckDraft = Effect.fn('LearningContent.discardKnowledgeCheckDraft')(
  function* (userId: UserId, target: KnowledgeCheckDraftRef) {
    const transaction = yield* Transaction
    const editorialChangeService = yield* EditorialChangeService

    return yield* transaction.run(
      editorialChangeService.changeContent(
        userId,
        contentEditPermission,
        discardKnowledgeCheckDraftOperation,
        () => target.checkId,
        Effect.gen(function* () {
          const oralEditingService = yield* OralEditingService
          const knowledgeCheckEditingService = yield* KnowledgeCheckEditingService

          const knowledgeCheckDraftRepository = yield* KnowledgeCheckDraftRepository
          yield* oralEditingService.lockOralQuestion(target.questionId)
          const check = yield* knowledgeCheckEditingService.lockKnowledgeCheck(target)

          yield* knowledgeCheckEditingService.requireOpenKnowledgeCheckDraft(check, target)

          if (check.published) {
            yield* knowledgeCheckDraftRepository.discardDraft(target.revisionId)
          } else {
            yield* knowledgeCheckDraftRepository.removeUnpublishedCheck(target.checkId)
          }

          return { checkRemoved: !check.published }
        }),
      ),
    )
  },
)
