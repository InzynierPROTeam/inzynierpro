import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { manualQuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import { createKnowledgeCheckOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import type { KnowledgeCheckDraftContent } from '../domain/KnowledgeCheckDraftModel.js'
import { ContentEditingService } from './ContentEditingService.js'
import { EditorialChangeService } from './EditorialChangeService.js'
import { KnowledgeCheckDraftRepository } from './KnowledgeCheckDraftRepository.js'
import { KnowledgeCheckEditingService } from './KnowledgeCheckEditingService.js'
import { OralEditingService } from './OralEditingService.js'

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
