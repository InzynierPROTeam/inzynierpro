import { contentVerifyPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { verifyWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'

import type { DraftVerification } from '../domain/question-draft.model.js'
import type { WrittenDraftRef } from '../domain/written-draft.model.js'
import { DraftVerificationService } from './draft-verification.service.js'
import { EditorialChangeService } from './editorial-change.service.js'
import { WrittenEditingService } from './written-editing.service.js'

export const verifyWrittenDraft = Effect.fn('LearningContent.verifyWrittenDraft')(function* (
  userId: UserId,
  target: WrittenDraftRef,
  verification: DraftVerification,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeContent(
      userId,
      contentVerifyPermission,
      verifyWrittenDraftOperation,
      () => target.questionId,
      Effect.gen(function* () {
        const writtenEditingService = yield* WrittenEditingService
        const draftVerificationService = yield* DraftVerificationService

        yield* writtenEditingService.requireOpenWrittenDraft(
          yield* writtenEditingService.lockWrittenQuestion(target.questionId),
          target,
        )

        yield* draftVerificationService.verifyWrittenDraft(userId, target.revisionId, verification)
      }),
    ),
  )
})
