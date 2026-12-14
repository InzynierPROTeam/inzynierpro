import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { manualQuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import { createKnowledgeCheckOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import type { KnowledgeCheckDraftContent } from '../domain/knowledge-check-draft.model.js'
import { changeContent, requireStoredAssets } from './content-editing.service.js'
import { KnowledgeCheckDraftRepository } from './knowledge-check-draft.repository.js'
import { requireOfferableBasis } from './knowledge-check-editing.service.js'
import { lockOralQuestion } from './oral-editing.service.js'

export const createKnowledgeCheckDraft = Effect.fn('LearningContent.createKnowledgeCheckDraft')(
  (userId: UserId, questionId: OralQuestionId, content: KnowledgeCheckDraftContent) =>
    changeContent(
      userId,
      contentEditPermission,
      createKnowledgeCheckOperation,
      draft => draft.checkId,
      Effect.gen(function* () {
        const knowledgeCheckDraftRepository = yield* KnowledgeCheckDraftRepository
        const question = yield* lockOralQuestion(questionId)

        yield* requireOfferableBasis(question, question.currentRevisionId)
        yield* requireStoredAssets(content.explanation)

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
