import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { discardWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import type { WrittenDraftRef } from '../domain/written-draft.model.js'
import { changeContent } from './content-editing.transaction.js'
import { WrittenDraftRepository } from './written-draft.repository.js'
import { WrittenEditingService } from './written-editing.service.js'

export const discardWrittenDraft = Effect.fn('LearningContent.discardWrittenDraft')(
  (userId: UserId, target: WrittenDraftRef) =>
    changeContent(
      userId,
      contentEditPermission,
      discardWrittenDraftOperation,
      () => target.questionId,
      Effect.gen(function* () {
        const writtenEditingService = yield* WrittenEditingService

        const writtenDraftRepository = yield* WrittenDraftRepository
        const question = yield* writtenEditingService.lockWrittenQuestion(target.questionId)

        yield* writtenEditingService.requireOpenWrittenDraft(question, target)

        if (question.published) {
          yield* writtenDraftRepository.discardDraft(target.revisionId)
        } else {
          yield* writtenDraftRepository.removeUnpublishedQuestion(target.questionId)
        }

        return { questionRemoved: !question.published }
      }),
    ),
)
