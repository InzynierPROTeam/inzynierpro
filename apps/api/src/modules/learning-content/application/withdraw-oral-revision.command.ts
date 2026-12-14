import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralRevisionId,
  OralQuestionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { withdrawOralRevisionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import { UnwithdrawableRevision } from '../domain/errors.js'
import { changeContent } from './content-editing.transaction.js'
import { LearningContentRepository } from './learning-content.repository.js'
import { OralDraftRepository } from './oral-draft.repository.js'
import { OralEditingService } from './oral-editing.service.js'

export const withdrawOralRevision = Effect.fn('LearningContent.withdrawOralRevision')(
  (
    userId: UserId,
    target: { readonly questionId: OralQuestionId; readonly revisionId: OralRevisionId },
    reason: string,
  ) =>
    changeContent(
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
