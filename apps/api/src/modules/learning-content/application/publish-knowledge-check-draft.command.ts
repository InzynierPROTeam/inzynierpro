import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { hasValidKnowledgeCheckOptions } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { publishKnowledgeCheckDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { hasRichContent, RichContent } from '@inzpro/rich-content/rich-content'
import { Effect, Option, Schema } from 'effect'

import type { KnowledgeCheckDraftRef } from '../domain/knowledge-check-draft.model.js'
import { InvalidKnowledgeCheckContent } from '../domain/knowledge-check.errors.js'
import { changeContent } from './content-editing.transaction.js'
import { KnowledgeCheckDraftRepository } from './knowledge-check-draft.repository.js'
import { KnowledgeCheckEditingService } from './knowledge-check-editing.service.js'
import { OralEditingService } from './oral-editing.service.js'

export const publishKnowledgeCheckDraft = Effect.fn('LearningContent.publishKnowledgeCheckDraft')(
  (userId: UserId, target: KnowledgeCheckDraftRef, oralRevisionId: OralRevisionId) =>
    changeContent(
      userId,
      contentPublishPermission,
      publishKnowledgeCheckDraftOperation,
      () => target.checkId,
      Effect.gen(function* () {
        const oralEditingService = yield* OralEditingService
        const knowledgeCheckEditingService = yield* KnowledgeCheckEditingService

        const knowledgeCheckDraftRepository = yield* KnowledgeCheckDraftRepository
        const question = yield* oralEditingService.lockOralQuestion(target.questionId)

        yield* knowledgeCheckEditingService.requireOpenKnowledgeCheckDraft(
          yield* knowledgeCheckEditingService.lockKnowledgeCheck(target),
          target,
        )
        yield* knowledgeCheckEditingService.requireOfferableBasis(question, oralRevisionId)

        const content = yield* knowledgeCheckDraftRepository.publishableContent(target.revisionId)

        const valid = Option.exists(
          content,
          ({ format, options, explanation }) =>
            hasValidKnowledgeCheckOptions(format, options) &&
            Schema.is(RichContent)(explanation) &&
            hasRichContent(explanation),
        )

        if (!valid) {
          return yield* new InvalidKnowledgeCheckContent()
        }

        yield* knowledgeCheckDraftRepository.publishDraft({
          checkId: target.checkId,
          revisionId: target.revisionId,
          oralRevisionId,
        })
      }),
    ),
)
