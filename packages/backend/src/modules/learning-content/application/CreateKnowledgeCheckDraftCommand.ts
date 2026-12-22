import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { manualQuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import { createKnowledgeCheckOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'

import type { KnowledgeCheckDraftContent } from '../domain/knowledge-check-draft.model.js'
import { ContentEditingService } from './content-editing.service.js'
import { EditorialChangeService } from './editorial-change.service.js'
import { KnowledgeCheckDraftRepository } from './knowledge-check-draft.repository.js'
import { KnowledgeCheckEditingService } from './knowledge-check-editing.service.js'
import { OralEditingService } from './oral-editing.service.js'

export const createKnowledgeCheckDraft = Effect.fn('LearningContent.createKnowledgeCheckDraft')(
  function* (userId: UserId, questionId: OralQuestionId, content: KnowledgeCheckDraftContent) {
    const transaction = yield* Transaction
    const editorialChangeService = yield* EditorialChangeService

    return yield* transaction.run(
      editorialChangeService.changeContent(
        userId,
        contentEditPermission,
        createKnowledgeCheckOperation,
        draft => draft.checkId,
        Effect.gen(function* () {
          const oralEditingService = yield* OralEditingService
          const knowledgeCheckEditingService = yield* KnowledgeCheckEditingService
          const contentEditingService = yield* ContentEditingService

          const knowledgeCheckDraftRepository = yield* KnowledgeCheckDraftRepository
          const question = yield* oralEditingService.lockOralQuestion(questionId)

          yield* knowledgeCheckEditingService.requireOfferableBasis(
            question,
            question.currentRevisionId,
          )
          yield* contentEditingService.requireStoredAssets(content.explanation)

          return yield* knowledgeCheckDraftRepository.createCheck({
            questionId,
            oralRevisionId: question.currentRevisionId,
            authorId: userId,
            content,
            origin: manualQuestionOrigin,
          })
        }),
      ),
    )
  },
)
