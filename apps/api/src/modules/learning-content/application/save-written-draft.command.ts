import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'

import type { WrittenDraftContent, WrittenDraftRef } from '../domain/written-draft.model.js'
import {
  editContent,
  lockWrittenQuestion,
  requireOpenDraft,
  requireStoredAssets,
} from './content-editing.service.js'
import { WrittenDraftRepository } from './written-draft.repository.js'

export const saveWrittenDraft = Effect.fn('LearningContent.saveWrittenDraft')(
  (userId: UserId, target: WrittenDraftRef, content: WrittenDraftContent) =>
    editContent(
      userId,
      Effect.gen(function* () {
        const writtenDraftRepository = yield* WrittenDraftRepository

        yield* requireOpenDraft(yield* lockWrittenQuestion(target.questionId), target)

        yield* requireStoredAssets(content.explanation)

        const version = yield* writtenDraftRepository.saveDraft(target.revisionId, content)

        return { questionId: target.questionId, revisionId: target.revisionId, version }
      }),
    ),
)
