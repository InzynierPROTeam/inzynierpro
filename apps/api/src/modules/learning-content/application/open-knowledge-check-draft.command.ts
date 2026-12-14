import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { openKnowledgeCheckDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'

import type { KnowledgeCheckTarget } from '../domain/knowledge-check-draft.model.js'
import { changeContent } from './content-editing.transaction.js'
import { KnowledgeCheckDraftRepository } from './knowledge-check-draft.repository.js'
import { KnowledgeCheckEditingService } from './knowledge-check-editing.service.js'
import { OralEditingService } from './oral-editing.service.js'

export const openKnowledgeCheckDraft = Effect.fn('LearningContent.openKnowledgeCheckDraft')(
  (userId: UserId, target: KnowledgeCheckTarget) =>
    changeContent(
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
