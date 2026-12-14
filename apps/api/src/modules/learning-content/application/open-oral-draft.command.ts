import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { manualQuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import { initialRevision } from '@inzpro/domain/modules/learning-content/question-revision'
import { openOralDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'

import { changeContent } from './content-editing.transaction.js'
import { OralDraftRepository } from './oral-draft.repository.js'
import { OralEditingService } from './oral-editing.service.js'

export const openOralDraft = Effect.fn('LearningContent.openOralDraft')(
  (userId: UserId, questionId: OralQuestionId) =>
    changeContent(
      userId,
      contentEditPermission,
      openOralDraftOperation,
      () => questionId,
      Effect.gen(function* () {
        const oralEditingService = yield* OralEditingService

        const oralDraftRepository = yield* OralDraftRepository
        const question = yield* oralEditingService.lockOralQuestion(questionId)

        if (Option.isSome(question.draft)) {
          const { revisionId, version } = question.draft.value

          return { questionId, revisionId, version }
        }

        return yield* oralDraftRepository.copyRevisionToDraft({
          questionId,
          sourceRevisionId: question.currentRevisionId,
          authorId: userId,
          origin: manualQuestionOrigin,
          changeKind: initialRevision,
        })
      }),
    ),
)
