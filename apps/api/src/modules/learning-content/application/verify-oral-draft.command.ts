import { contentVerifyPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { verifyOralDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import type { OralDraftRef } from '../domain/oral-draft.model.js'
import type { DraftVerification } from '../domain/question-draft.model.js'
import { changeContent } from './content-editing.service.js'
import { verifyQuestionDraft } from './draft-verification.service.js'
import { OralDraftRepository } from './oral-draft.repository.js'
import { lockOralQuestion, requireOpenOralDraft } from './oral-editing.service.js'

export const verifyOralDraft = Effect.fn('LearningContent.verifyOralDraft')(
  (userId: UserId, target: OralDraftRef, verification: DraftVerification) =>
    changeContent(
      userId,
      contentVerifyPermission,
      verifyOralDraftOperation,
      () => target.questionId,
      Effect.gen(function* () {
        const oralDraftRepository = yield* OralDraftRepository

        yield* requireOpenOralDraft(yield* lockOralQuestion(target.questionId), target)

        yield* verifyQuestionDraft(userId, target.revisionId, verification, oralDraftRepository)
      }),
    ),
)
