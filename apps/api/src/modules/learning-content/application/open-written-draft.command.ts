import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Effect, Option } from 'effect'

import { editContent, lockWrittenQuestion } from './content-editing.service.js'
import { WrittenDraftRepository } from './written-draft.repository.js'

export const openWrittenDraft = Effect.fn('LearningContent.openWrittenDraft')(
  (userId: UserId, questionId: WrittenQuestionId) =>
    editContent(
      userId,
      Effect.gen(function* () {
        const writtenDraftRepository = yield* WrittenDraftRepository
        const question = yield* lockWrittenQuestion(questionId)

        if (Option.isSome(question.draft)) {
          return { questionId, ...question.draft.value }
        }

        return yield* writtenDraftRepository.copyRevisionToDraft({
          questionId,
          sourceRevisionId: question.currentRevisionId,
          authorId: userId,
        })
      }),
    ),
)
