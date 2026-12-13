import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { saveWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import type { WrittenDraftContent, WrittenDraftRef } from '../domain/written-draft.model.js'
import {
  changeContent,
  requireReferenceDocuments,
  requireStoredAssets,
} from './content-editing.service.js'
import { WrittenDraftRepository } from './written-draft.repository.js'
import { lockWrittenQuestion, requireOpenWrittenDraft } from './written-editing.service.js'

export const saveWrittenDraft = Effect.fn('LearningContent.saveWrittenDraft')(
  (userId: UserId, target: WrittenDraftRef, content: WrittenDraftContent) =>
    changeContent(
      userId,
      contentEditPermission,
      saveWrittenDraftOperation,
      () => target.questionId,
      Effect.gen(function* () {
        const writtenDraftRepository = yield* WrittenDraftRepository

        yield* requireOpenWrittenDraft(yield* lockWrittenQuestion(target.questionId), target)

        yield* requireStoredAssets(content.explanation)
        yield* requireReferenceDocuments(content.references)

        const version = yield* writtenDraftRepository.saveDraft(target.revisionId, content)

        return { questionId: target.questionId, revisionId: target.revisionId, version }
      }),
    ),
)
