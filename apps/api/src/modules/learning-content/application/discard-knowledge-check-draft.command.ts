import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { discardKnowledgeCheckDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import type { KnowledgeCheckDraftRef } from '../domain/knowledge-check-draft.model.js'
import { changeContent } from './content-editing.transaction.js'
import { KnowledgeCheckDraftRepository } from './knowledge-check-draft.repository.js'
import { KnowledgeCheckEditingService } from './knowledge-check-editing.service.js'
import { OralEditingService } from './oral-editing.service.js'

export const discardKnowledgeCheckDraft = Effect.fn('LearningContent.discardKnowledgeCheckDraft')(
  (userId: UserId, target: KnowledgeCheckDraftRef) =>
    changeContent(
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
