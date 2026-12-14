import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { saveOralDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import type { OralDraftContent, OralDraftRef } from '../domain/oral-draft.model.js'
import { ContentEditingService } from './content-editing.service.js'
import { changeContent } from './content-editing.transaction.js'
import { OralDraftRepository } from './oral-draft.repository.js'
import { OralEditingService } from './oral-editing.service.js'

export const saveOralDraft = Effect.fn('LearningContent.saveOralDraft')(
  (userId: UserId, target: OralDraftRef, content: OralDraftContent) =>
    changeContent(
      userId,
      contentEditPermission,
      saveOralDraftOperation,
      () => target.questionId,
      Effect.gen(function* () {
        const oralEditingService = yield* OralEditingService
        const contentEditingService = yield* ContentEditingService

        const oralDraftRepository = yield* OralDraftRepository

        yield* oralEditingService.requireOpenOralDraft(
          yield* oralEditingService.lockOralQuestion(target.questionId),
          target,
        )

        yield* contentEditingService.requireStoredAssets(content.body)
        yield* contentEditingService.requireStoredAssets(content.answer)
        yield* contentEditingService.requireReferenceDocuments(content.references)

        const version = yield* oralDraftRepository.saveDraft(target.revisionId, content)

        return { questionId: target.questionId, revisionId: target.revisionId, version }
      }),
    ),
)
