import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { saveKnowledgeCheckDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import type {
  KnowledgeCheckDraftContent,
  KnowledgeCheckDraftRef,
} from '../domain/knowledge-check-draft.model.js'
import { changeContent, requireStoredAssets } from './content-editing.service.js'
import { KnowledgeCheckDraftRepository } from './knowledge-check-draft.repository.js'
import {
  lockKnowledgeCheck,
  requireOpenKnowledgeCheckDraft,
} from './knowledge-check-editing.service.js'
import { lockOralQuestion } from './oral-editing.service.js'

export const saveKnowledgeCheckDraft = Effect.fn('LearningContent.saveKnowledgeCheckDraft')(
  (userId: UserId, target: KnowledgeCheckDraftRef, content: KnowledgeCheckDraftContent) =>
    changeContent(
      userId,
      contentEditPermission,
      saveKnowledgeCheckDraftOperation,
      () => target.checkId,
      Effect.gen(function* () {
        const knowledgeCheckDraftRepository = yield* KnowledgeCheckDraftRepository
        const question = yield* lockOralQuestion(target.questionId)

        yield* requireOpenKnowledgeCheckDraft(yield* lockKnowledgeCheck(target), target)
        yield* requireStoredAssets(content.explanation)

        const version = yield* knowledgeCheckDraftRepository.saveDraft({
          revisionId: target.revisionId,
          oralRevisionId: question.currentRevisionId,
          content,
        })

        return { ...target, version }
      }),
    ),
)
