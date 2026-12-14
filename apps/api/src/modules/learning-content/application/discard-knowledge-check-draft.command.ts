import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { discardKnowledgeCheckDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import type { KnowledgeCheckDraftRef } from '../domain/knowledge-check-draft.model.js'
import { changeContent } from './content-editing.service.js'
import { KnowledgeCheckDraftRepository } from './knowledge-check-draft.repository.js'
import {
  lockKnowledgeCheck,
  requireOpenKnowledgeCheckDraft,
} from './knowledge-check-editing.service.js'
import { lockOralQuestion } from './oral-editing.service.js'

export const discardKnowledgeCheckDraft = Effect.fn('LearningContent.discardKnowledgeCheckDraft')(
  (userId: UserId, target: KnowledgeCheckDraftRef) =>
    changeContent(
      userId,
      contentEditPermission,
      discardKnowledgeCheckDraftOperation,
      () => target.checkId,
      Effect.gen(function* () {
        const knowledgeCheckDraftRepository = yield* KnowledgeCheckDraftRepository
        yield* lockOralQuestion(target.questionId)
        const check = yield* lockKnowledgeCheck(target)

        yield* requireOpenKnowledgeCheckDraft(check, target)

        if (check.published) {
          yield* knowledgeCheckDraftRepository.discardDraft(target.revisionId)
        } else {
          yield* knowledgeCheckDraftRepository.removeUnpublishedCheck(target.checkId)
        }

        return { checkRemoved: !check.published }
      }),
    ),
)
