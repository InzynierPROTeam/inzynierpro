import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { saveOralDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import type { OralDraftContent, OralDraftRef } from '../domain/oral-draft.model.js'
import {
  changeContent,
  requireReferenceDocuments,
  requireStoredAssets,
} from './content-editing.service.js'
import { OralDraftRepository } from './oral-draft.repository.js'
import { lockOralQuestion, requireOpenOralDraft } from './oral-editing.service.js'

export const saveOralDraft = Effect.fn('LearningContent.saveOralDraft')(
  (userId: UserId, target: OralDraftRef, content: OralDraftContent) =>
    changeContent(
      userId,
      contentEditPermission,
      saveOralDraftOperation,
      () => target.questionId,
      Effect.gen(function* () {
        const oralDraftRepository = yield* OralDraftRepository

        yield* requireOpenOralDraft(yield* lockOralQuestion(target.questionId), target)

        yield* requireStoredAssets(content.body)
        yield* requireStoredAssets(content.answer)
        yield* requireReferenceDocuments(content.references)

        const version = yield* oralDraftRepository.saveDraft(target.revisionId, content)

        return { questionId: target.questionId, revisionId: target.revisionId, version }
      }),
    ),
)
