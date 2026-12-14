import { contentVerifyPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { verifyWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import type { DraftVerification } from '../domain/question-draft.model.js'
import type { WrittenDraftRef } from '../domain/written-draft.model.js'
import { changeContent } from './content-editing.transaction.js'
import { DraftVerificationService } from './draft-verification.service.js'
import { WrittenEditingService } from './written-editing.service.js'

export const verifyWrittenDraft = Effect.fn('LearningContent.verifyWrittenDraft')(
  (userId: UserId, target: WrittenDraftRef, verification: DraftVerification) =>
    changeContent(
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
