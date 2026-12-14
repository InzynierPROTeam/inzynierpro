import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  initialRevision,
  type RevisionChangeKind,
} from '@inzpro/domain/modules/learning-content/question-revision'
import { publishOralDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { hasRichContent, RichContent } from '@inzpro/rich-content/rich-content'
import { Effect, Option, Schema } from 'effect'

import { MismatchedChangeKind } from '../domain/errors.js'
import { InvalidOralDraftContent, UnverifiedOralDraft } from '../domain/oral-draft.errors.js'
import type { OralDraftRef } from '../domain/oral-draft.model.js'
import { changeContent } from './content-editing.transaction.js'
import { OralDraftRepository } from './oral-draft.repository.js'
import { OralEditingService } from './oral-editing.service.js'

export const publishOralDraft = Effect.fn('LearningContent.publishOralDraft')(
  (userId: UserId, target: OralDraftRef, changeKind: Option.Option<RevisionChangeKind>) =>
    changeContent(
      userId,
      contentPublishPermission,
      publishOralDraftOperation,
      () => target.questionId,
      Effect.gen(function* () {
        const oralEditingService = yield* OralEditingService

        const oralDraftRepository = yield* OralDraftRepository
        const question = yield* oralEditingService.lockOralQuestion(target.questionId)

        yield* oralEditingService.requireOpenOralDraft(question, target)

        if (!Option.exists(question.draft, draft => draft.verified)) {
          return yield* new UnverifiedOralDraft()
        }

        if (question.published !== Option.isSome(changeKind)) {
          return yield* new MismatchedChangeKind()
        }

        const content = yield* oralDraftRepository.publishableContent(target.revisionId)

        const valid = Option.exists(
          content,
          ({ body, answer }) =>
            Schema.is(RichContent)(body) &&
            hasRichContent(body) &&
            Schema.is(RichContent)(answer) &&
            hasRichContent(answer),
        )

        if (!valid) {
          return yield* new InvalidOralDraftContent()
        }

        yield* oralDraftRepository.publishDraft({
          questionId: target.questionId,
          revisionId: target.revisionId,
          changeKind: Option.getOrElse(changeKind, () => initialRevision),
        })
      }),
    ),
)
