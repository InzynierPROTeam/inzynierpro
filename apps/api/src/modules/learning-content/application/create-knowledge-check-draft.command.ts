import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { manualQuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import { createKnowledgeCheckOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import type { KnowledgeCheckDraftContent } from '../domain/knowledge-check-draft.model.js'
import { ContentEditingService } from './content-editing.service.js'
import { changeContent } from './content-editing.transaction.js'
import { KnowledgeCheckDraftRepository } from './knowledge-check-draft.repository.js'
import { KnowledgeCheckEditingService } from './knowledge-check-editing.service.js'
import { OralEditingService } from './oral-editing.service.js'

export const createKnowledgeCheckDraft = Effect.fn('LearningContent.createKnowledgeCheckDraft')(
  (userId: UserId, questionId: OralQuestionId, content: KnowledgeCheckDraftContent) =>
    changeContent(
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
