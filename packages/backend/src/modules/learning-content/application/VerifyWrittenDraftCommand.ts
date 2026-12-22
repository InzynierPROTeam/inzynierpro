import { contentVerifyPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { verifyWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import type { DraftVerification } from '../domain/QuestionDraftModel.js'
import type { WrittenDraftRef } from '../domain/WrittenDraftModel.js'
import { DraftVerificationService } from './DraftVerificationService.js'
import { EditorialChangeService } from './EditorialChangeService.js'
import { WrittenEditingService } from './WrittenEditingService.js'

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
