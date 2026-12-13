import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { discardWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import type { WrittenDraftRef } from '../domain/written-draft.model.js'
import { changeContent } from './content-editing.service.js'
import { WrittenDraftRepository } from './written-draft.repository.js'
import { lockWrittenQuestion, requireOpenWrittenDraft } from './written-editing.service.js'

export const discardWrittenDraft = Effect.fn('LearningContent.discardWrittenDraft')(
  (userId: UserId, target: WrittenDraftRef) =>
    changeContent(
      userId,
      contentEditPermission,
      discardWrittenDraftOperation,
      () => target.questionId,
      Effect.gen(function* () {
        const writtenDraftRepository = yield* WrittenDraftRepository
        const question = yield* lockWrittenQuestion(target.questionId)

        yield* requireOpenWrittenDraft(question, target)

        if (question.published) {
          yield* writtenDraftRepository.discardDraft(target.revisionId)
        } else {
          yield* writtenDraftRepository.removeUnpublishedQuestion(target.questionId)
        }

        return { questionRemoved: !question.published }
      }),
    ),
)
