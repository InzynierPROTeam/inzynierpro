import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { reapproveKnowledgeCheckOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import type { KnowledgeCheckRevisionRef } from '../domain/knowledge-check-draft.model.js'
import { UnreapprovableKnowledgeCheck } from '../domain/knowledge-check.errors.js'
import { awaitsReapproval } from '../domain/knowledge-check.rules.js'
import { changeContent } from './content-editing.transaction.js'
import { KnowledgeCheckDraftRepository } from './knowledge-check-draft.repository.js'
import { KnowledgeCheckEditingService } from './knowledge-check-editing.service.js'
import { OralEditingService } from './oral-editing.service.js'

export const reapproveKnowledgeCheck = Effect.fn('LearningContent.reapproveKnowledgeCheck')(
  (userId: UserId, target: KnowledgeCheckRevisionRef, oralRevisionId: OralRevisionId) =>
    changeContent(
      userId,
      contentPublishPermission,
      reapproveKnowledgeCheckOperation,
      () => target.checkId,
      Effect.gen(function* () {
        const oralEditingService = yield* OralEditingService
        const knowledgeCheckEditingService = yield* KnowledgeCheckEditingService

        const knowledgeCheckDraftRepository = yield* KnowledgeCheckDraftRepository
        const question = yield* oralEditingService.lockOralQuestion(target.questionId)
        const check = yield* knowledgeCheckEditingService.lockKnowledgeCheck(target)

        if (!awaitsReapproval(check, target.revisionId)) {
          return yield* new UnreapprovableKnowledgeCheck()
        }

        yield* knowledgeCheckEditingService.requireOfferableBasis(question, oralRevisionId)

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
