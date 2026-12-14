import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { reapproveKnowledgeCheckOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import type { KnowledgeCheckRevisionRef } from '../domain/knowledge-check-draft.model.js'
import { UnreapprovableKnowledgeCheck } from '../domain/knowledge-check.errors.js'
import { awaitsReapproval } from '../domain/knowledge-check.rules.js'
import { changeContent } from './content-editing.service.js'
import { KnowledgeCheckDraftRepository } from './knowledge-check-draft.repository.js'
import { lockKnowledgeCheck, requireOfferableBasis } from './knowledge-check-editing.service.js'
import { lockOralQuestion } from './oral-editing.service.js'

export const reapproveKnowledgeCheck = Effect.fn('LearningContent.reapproveKnowledgeCheck')(
  (userId: UserId, target: KnowledgeCheckRevisionRef, oralRevisionId: OralRevisionId) =>
    changeContent(
      userId,
      contentPublishPermission,
      reapproveKnowledgeCheckOperation,
      () => target.checkId,
      Effect.gen(function* () {
        const knowledgeCheckDraftRepository = yield* KnowledgeCheckDraftRepository
        const question = yield* lockOralQuestion(target.questionId)
        const check = yield* lockKnowledgeCheck(target)

        if (!awaitsReapproval(check, target.revisionId)) {
          return yield* new UnreapprovableKnowledgeCheck()
        }

        yield* requireOfferableBasis(question, oralRevisionId)

        const copy = yield* knowledgeCheckDraftRepository.copyRevision({
          checkId: target.checkId,
          sourceRevisionId: target.revisionId,
          oralRevisionId,
          authorId: userId,
        })

        yield* knowledgeCheckDraftRepository.publishDraft({
          checkId: target.checkId,
          revisionId: copy.revisionId,
          oralRevisionId,
        })
      }),
    ),
)
