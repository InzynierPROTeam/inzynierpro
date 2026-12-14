import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  initialRevision,
  type RevisionChangeKind,
} from '@inzpro/domain/modules/learning-content/question-revision'
import { publishWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'

import { MismatchedChangeKind } from '../domain/errors.js'
import { UnverifiedWrittenDraft } from '../domain/written-draft.errors.js'
import type { WrittenDraftRef } from '../domain/written-draft.model.js'
import { changeContent } from './content-editing.transaction.js'
import { WrittenDraftRepository } from './written-draft.repository.js'
import { WrittenEditingService } from './written-editing.service.js'

export const publishWrittenDraft = Effect.fn('LearningContent.publishWrittenDraft')(
  (userId: UserId, target: WrittenDraftRef, changeKind: Option.Option<RevisionChangeKind>) =>
    changeContent(
      userId,
      contentPublishPermission,
      publishWrittenDraftOperation,
      () => target.questionId,
      Effect.gen(function* () {
        const writtenEditingService = yield* WrittenEditingService

        const writtenDraftRepository = yield* WrittenDraftRepository
        const question = yield* writtenEditingService.lockWrittenQuestion(target.questionId)

        yield* writtenEditingService.requireOpenWrittenDraft(question, target)

        if (!Option.exists(question.draft, draft => draft.verified)) {
          return yield* new UnverifiedWrittenDraft()
        }

        if (question.published !== Option.isSome(changeKind)) {
          return yield* new MismatchedChangeKind()
        }

        yield* writtenDraftRepository.publishDraft({
          questionId: target.questionId,
          revisionId: target.revisionId,
          changeKind: Option.getOrElse(changeKind, () => initialRevision),
        })
      }),
    ),
)
