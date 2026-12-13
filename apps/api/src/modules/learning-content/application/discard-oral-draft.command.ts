import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { discardOralDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import type { OralDraftRef } from '../domain/oral-draft.model.js'
import { changeContent } from './content-editing.service.js'
import { OralDraftRepository } from './oral-draft.repository.js'
import { lockOralQuestion, requireOpenOralDraft } from './oral-editing.service.js'

export const discardOralDraft = Effect.fn('LearningContent.discardOralDraft')(
  (userId: UserId, target: OralDraftRef) =>
    changeContent(
      userId,
      contentEditPermission,
      discardOralDraftOperation,
      () => target.questionId,
      Effect.gen(function* () {
        const oralDraftRepository = yield* OralDraftRepository
        const question = yield* lockOralQuestion(target.questionId)

        yield* requireOpenOralDraft(question, target)

        if (question.published) {
          yield* oralDraftRepository.discardDraft(target.revisionId)
        } else {
          yield* oralDraftRepository.removeUnpublishedQuestion(target.questionId)
        }

        return { questionRemoved: !question.published }
      }),
    ),
)
