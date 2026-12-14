import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { saveKnowledgeCheckDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import type {
  KnowledgeCheckDraftContent,
  KnowledgeCheckDraftRef,
} from '../domain/knowledge-check-draft.model.js'
import { ContentEditingService } from './content-editing.service.js'
import { changeContent } from './content-editing.transaction.js'
import { KnowledgeCheckDraftRepository } from './knowledge-check-draft.repository.js'
import { KnowledgeCheckEditingService } from './knowledge-check-editing.service.js'
import { OralEditingService } from './oral-editing.service.js'

export const saveKnowledgeCheckDraft = Effect.fn('LearningContent.saveKnowledgeCheckDraft')(
  (userId: UserId, target: KnowledgeCheckDraftRef, content: KnowledgeCheckDraftContent) =>
    changeContent(
      userId,
      contentEditPermission,
      saveKnowledgeCheckDraftOperation,
      () => target.checkId,
      Effect.gen(function* () {
        const oralEditingService = yield* OralEditingService
        const knowledgeCheckEditingService = yield* KnowledgeCheckEditingService
        const contentEditingService = yield* ContentEditingService

        const knowledgeCheckDraftRepository = yield* KnowledgeCheckDraftRepository
        const question = yield* oralEditingService.lockOralQuestion(target.questionId)

        yield* knowledgeCheckEditingService.requireOpenKnowledgeCheckDraft(
          yield* knowledgeCheckEditingService.lockKnowledgeCheck(target),
          target,
        )
        yield* contentEditingService.requireStoredAssets(content.explanation)

        const version = yield* knowledgeCheckDraftRepository.saveDraft({
          revisionId: target.revisionId,
          oralRevisionId: question.currentRevisionId,
          content,
        })

        return { ...target, version }
      }),
    ),
)
