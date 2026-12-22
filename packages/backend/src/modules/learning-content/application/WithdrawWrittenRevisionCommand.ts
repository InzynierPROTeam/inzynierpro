import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { withdrawWrittenRevisionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import { UnwithdrawableRevision } from '../domain/Errors.js'
import { EditorialChangeService } from './EditorialChangeService.js'
import { LearningContentRepository } from './LearningContentRepository.js'
import { WrittenEditingService } from './WrittenEditingService.js'

export const withdrawWrittenRevision = Effect.fn('LearningContent.withdrawWrittenRevision')(
  function* (
    userId: UserId,
    target: { readonly questionId: WrittenQuestionId; readonly revisionId: QuestionRevisionId },
    reason: string,
  ) {
    const transaction = yield* Transaction
    const editorialChangeService = yield* EditorialChangeService

    return yield* transaction.run(
      editorialChangeService.changeContent(
        userId,
        contentPublishPermission,
        withdrawWrittenRevisionOperation,
        () => target.questionId,
        Effect.gen(function* () {
          const writtenEditingService = yield* WrittenEditingService

          const learningContentRepository = yield* LearningContentRepository
          const question = yield* writtenEditingService.lockWrittenQuestion(target.questionId)

          const isLive =
            question.currentRevisionId === target.revisionId &&
            question.published &&
            !question.withdrawn

          if (!isLive) {
            return yield* new UnwithdrawableRevision()
          }

          yield* learningContentRepository.withdrawRevision({
            revisionId: target.revisionId,
            reason,
          })
        }),
      ),
    )
  },
)
