import { contentPublishPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { withdrawWrittenRevisionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import { UnwithdrawableRevision } from '../domain/errors.js'
import { changeContent } from './content-editing.service.js'
import { LearningContentRepository } from './learning-content.repository.js'
import { lockWrittenQuestion } from './written-editing.service.js'

export const withdrawWrittenRevision = Effect.fn('LearningContent.withdrawWrittenRevision')(
  (
    userId: UserId,
    target: { readonly questionId: WrittenQuestionId; readonly revisionId: QuestionRevisionId },
    reason: string,
  ) =>
    changeContent(
      userId,
      contentPublishPermission,
      withdrawWrittenRevisionOperation,
      () => target.questionId,
      Effect.gen(function* () {
        const learningContentRepository = yield* LearningContentRepository
        const question = yield* lockWrittenQuestion(target.questionId)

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
