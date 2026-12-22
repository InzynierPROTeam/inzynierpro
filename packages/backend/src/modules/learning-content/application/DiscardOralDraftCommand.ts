import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { discardOralDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'

import type { OralDraftRef } from '../domain/oral-draft.model.js'
import { EditorialChangeService } from './editorial-change.service.js'
import { OralDraftRepository } from './oral-draft.repository.js'
import { OralEditingService } from './oral-editing.service.js'

export const discardOralDraft = Effect.fn('LearningContent.discardOralDraft')(function* (
  userId: UserId,
  target: OralDraftRef,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeContent(
      userId,
      contentEditPermission,
      discardOralDraftOperation,
      () => target.questionId,
      Effect.gen(function* () {
        const oralEditingService = yield* OralEditingService

        const oralDraftRepository = yield* OralDraftRepository
        const question = yield* oralEditingService.lockOralQuestion(target.questionId)

        yield* oralEditingService.requireOpenOralDraft(question, target)

        if (question.published) {
          yield* oralDraftRepository.discardDraft(target.revisionId)
        } else {
          yield* oralDraftRepository.removeUnpublishedQuestion(target.questionId)
        }

        return { questionRemoved: !question.published }
      }),
    ),
  )
})
