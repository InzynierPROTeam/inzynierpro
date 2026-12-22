import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { saveWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'

import type { WrittenDraftContent, WrittenDraftRef } from '../domain/written-draft.model.js'
import { ContentEditingService } from './content-editing.service.js'
import { EditorialChangeService } from './editorial-change.service.js'
import { WrittenDraftRepository } from './written-draft.repository.js'
import { WrittenEditingService } from './written-editing.service.js'

export const saveWrittenDraft = Effect.fn('LearningContent.saveWrittenDraft')(function* (
  userId: UserId,
  target: WrittenDraftRef,
  content: WrittenDraftContent,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeContent(
      userId,
      contentEditPermission,
      saveWrittenDraftOperation,
      () => target.questionId,
      Effect.gen(function* () {
        const writtenEditingService = yield* WrittenEditingService
        const contentEditingService = yield* ContentEditingService

        const writtenDraftRepository = yield* WrittenDraftRepository

        yield* writtenEditingService.requireOpenWrittenDraft(
          yield* writtenEditingService.lockWrittenQuestion(target.questionId),
          target,
        )

        yield* contentEditingService.requireStoredAssets(content.explanation)
        yield* contentEditingService.requireReferenceDocuments(content.references)

        const version = yield* writtenDraftRepository.saveDraft(target.revisionId, content)

        return { questionId: target.questionId, revisionId: target.revisionId, version }
      }),
    ),
  )
})
