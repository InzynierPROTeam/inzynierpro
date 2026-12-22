import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { discardWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import type { WrittenDraftRef } from '../domain/WrittenDraftModel.js'
import { EditorialChangeService } from './EditorialChangeService.js'
import { WrittenDraftRepository } from './WrittenDraftRepository.js'
import { WrittenEditingService } from './WrittenEditingService.js'

export const discardWrittenDraft = Effect.fn('LearningContent.discardWrittenDraft')(function* (
  userId: UserId,
  target: WrittenDraftRef,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeContent(
      userId,
      contentEditPermission,
      discardWrittenDraftOperation,
      () => target.questionId,
      Effect.gen(function* () {
        const writtenEditingService = yield* WrittenEditingService

        const writtenDraftRepository = yield* WrittenDraftRepository
        const question = yield* writtenEditingService.lockWrittenQuestion(target.questionId)

        yield* writtenEditingService.requireOpenWrittenDraft(question, target)

        if (question.published) {
          yield* writtenDraftRepository.discardDraft(target.revisionId)
        } else {
          yield* writtenDraftRepository.removeUnpublishedQuestion(target.questionId)
        }

        return { questionRemoved: !question.published }
      }),
    ),
  )
})
