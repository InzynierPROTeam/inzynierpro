import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralRevisionId,
  OralQuestionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { withdrawOralRevisionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import { UnwithdrawableRevision } from '../domain/Errors.js'
import { EditorialChangeService } from './EditorialChangeService.js'
import { LearningContentRepository } from './LearningContentRepository.js'
import { OralDraftRepository } from './OralDraftRepository.js'
import { OralEditingService } from './OralEditingService.js'

export const withdrawOralRevision = Effect.fn('LearningContent.withdrawOralRevision')(function* (
  userId: UserId,
  target: { readonly questionId: OralQuestionId; readonly revisionId: OralRevisionId },
  reason: string,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeContent(
      userId,
      contentPublishPermission,
      withdrawOralRevisionOperation,
      () => target.questionId,
      Effect.gen(function* () {
        const oralEditingService = yield* OralEditingService

        const learningContentRepository = yield* LearningContentRepository
        const oralDraftRepository = yield* OralDraftRepository
        yield* oralEditingService.lockOralQuestion(target.questionId)

        if (
          !(yield* oralDraftRepository.isWithdrawableRevision(target.questionId, target.revisionId))
        ) {
          return yield* new UnwithdrawableRevision()
        }

        yield* learningContentRepository.withdrawOralRevision({
          revisionId: target.revisionId,
          reason,
        })
      }),
    ),
  )
})
