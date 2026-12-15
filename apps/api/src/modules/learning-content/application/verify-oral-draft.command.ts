import { contentVerifyPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { verifyOralDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'

import type { OralDraftRef } from '../domain/oral-draft.model.js'
import type { DraftVerification } from '../domain/question-draft.model.js'
import { DraftVerificationService } from './draft-verification.service.js'
import { EditorialChangeService } from './editorial-change.service.js'
import { OralEditingService } from './oral-editing.service.js'

export const verifyOralDraft = Effect.fn('LearningContent.verifyOralDraft')(function* (
  userId: UserId,
  target: OralDraftRef,
  verification: DraftVerification,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeContent(
      userId,
      contentVerifyPermission,
      verifyOralDraftOperation,
      () => target.questionId,
      Effect.gen(function* () {
        const oralEditingService = yield* OralEditingService
        const draftVerificationService = yield* DraftVerificationService

        yield* oralEditingService.requireOpenOralDraft(
          yield* oralEditingService.lockOralQuestion(target.questionId),
          target,
        )

        yield* draftVerificationService.verifyOralDraft(userId, target.revisionId, verification)
      }),
    ),
  )
})
