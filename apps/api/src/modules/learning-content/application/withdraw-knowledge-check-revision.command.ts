import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { withdrawKnowledgeCheckRevisionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import type { KnowledgeCheckRevisionRef } from '../domain/knowledge-check-draft.model.js'
import { UnwithdrawableKnowledgeCheckRevision } from '../domain/knowledge-check.errors.js'
import { changeContent } from './content-editing.service.js'
import { KnowledgeCheckDraftRepository } from './knowledge-check-draft.repository.js'
import { lockKnowledgeCheck } from './knowledge-check-editing.service.js'
import { lockOralQuestion } from './oral-editing.service.js'

export const withdrawKnowledgeCheckRevision = Effect.fn(
  'LearningContent.withdrawKnowledgeCheckRevision',
)((userId: UserId, target: KnowledgeCheckRevisionRef, reason: string) =>
  changeContent(
    userId,
    contentPublishPermission,
    withdrawKnowledgeCheckRevisionOperation,
    () => target.checkId,
    Effect.gen(function* () {
      const knowledgeCheckDraftRepository = yield* KnowledgeCheckDraftRepository
      yield* lockOralQuestion(target.questionId)
      const check = yield* lockKnowledgeCheck(target)

      if (!check.published || check.withdrawn || check.currentRevisionId !== target.revisionId) {
        return yield* new UnwithdrawableKnowledgeCheckRevision()
      }

      yield* knowledgeCheckDraftRepository.withdrawRevision({
        revisionId: target.revisionId,
        reason,
      })
    }),
  ),
)
