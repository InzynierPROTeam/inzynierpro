import { contentVerifyPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { verifyWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import type { DraftVerification } from '../domain/question-draft.model.js'
import type { WrittenDraftRef } from '../domain/written-draft.model.js'
import { changeContent } from './content-editing.service.js'
import { verifyQuestionDraft } from './draft-verification.service.js'
import { WrittenDraftRepository } from './written-draft.repository.js'
import { lockWrittenQuestion, requireOpenWrittenDraft } from './written-editing.service.js'

export const verifyWrittenDraft = Effect.fn('LearningContent.verifyWrittenDraft')(
  (userId: UserId, target: WrittenDraftRef, verification: DraftVerification) =>
    changeContent(
      userId,
      contentVerifyPermission,
      verifyWrittenDraftOperation,
      () => target.questionId,
      Effect.gen(function* () {
        const writtenDraftRepository = yield* WrittenDraftRepository

        yield* requireOpenWrittenDraft(yield* lockWrittenQuestion(target.questionId), target)

        yield* verifyQuestionDraft(userId, target.revisionId, verification, writtenDraftRepository)
      }),
    ),
)
