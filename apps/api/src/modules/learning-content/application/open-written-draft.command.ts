import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { manualQuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { openWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'

import { changeContent } from './content-editing.transaction.js'
import { WrittenDraftRepository } from './written-draft.repository.js'
import { WrittenEditingService } from './written-editing.service.js'

export const openWrittenDraft = Effect.fn('LearningContent.openWrittenDraft')(
  (userId: UserId, questionId: WrittenQuestionId) =>
    changeContent(
      userId,
      contentEditPermission,
      openWrittenDraftOperation,
      () => questionId,
      Effect.gen(function* () {
        const writtenEditingService = yield* WrittenEditingService

        const writtenDraftRepository = yield* WrittenDraftRepository
        const question = yield* writtenEditingService.lockWrittenQuestion(questionId)

        if (Option.isSome(question.draft)) {
          const { revisionId, version } = question.draft.value

          return { questionId, revisionId, version }
        }

        return yield* writtenDraftRepository.copyRevisionToDraft({
          questionId,
          sourceRevisionId: question.currentRevisionId,
          authorId: userId,
          origin: manualQuestionOrigin,
        })
      }),
    ),
)
