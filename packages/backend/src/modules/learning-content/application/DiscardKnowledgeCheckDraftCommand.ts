import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { discardKnowledgeCheckDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import type { KnowledgeCheckDraftRef } from '../domain/KnowledgeCheckDraftModel.js'
import { EditorialChangeService } from './EditorialChangeService.js'
import { KnowledgeCheckDraftRepository } from './KnowledgeCheckDraftRepository.js'
import { KnowledgeCheckEditingService } from './KnowledgeCheckEditingService.js'
import { OralEditingService } from './OralEditingService.js'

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
