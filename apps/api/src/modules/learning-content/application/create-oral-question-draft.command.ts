import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { manualQuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import { initialRevision } from '@inzpro/domain/modules/learning-content/question-revision'
import {
  createOralQuestionOperation,
  setOralQuestionPathsOperation,
} from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffActivityService } from '~api/modules/staff/application/staff-activity.service.js'

import { UnknownOralCategory } from '../domain/oral-draft.errors.js'
import type { NewOralQuestionDraft } from '../domain/oral-draft.model.js'
import { ContentEditingService } from './content-editing.service.js'
import { changeContent } from './content-editing.transaction.js'
import { OralDraftRepository } from './oral-draft.repository.js'
import { OralEditingService } from './oral-editing.service.js'

export const createOralQuestionDraft = Effect.fn('LearningContent.createOralQuestionDraft')(
  (userId: UserId, { categoryId, pathIds, ...content }: NewOralQuestionDraft) =>
    changeContent(
      userId,
      contentEditPermission,
      createOralQuestionOperation,
      draft => draft.questionId,
      Effect.gen(function* () {
        const contentEditingService = yield* ContentEditingService
        const oralEditingService = yield* OralEditingService

        const oralDraftRepository = yield* OralDraftRepository
        const staffActivityService = yield* StaffActivityService

        if (!(yield* oralDraftRepository.lockCategory(categoryId))) {
          return yield* new UnknownOralCategory()
        }

        yield* contentEditingService.requireStoredAssets(content.body)
        yield* contentEditingService.requireStoredAssets(content.answer)
        yield* contentEditingService.requireReferenceDocuments(content.references)

        const draft = yield* oralDraftRepository.createQuestion({
          categoryId,
          authorId: userId,
          content,
          origin: manualQuestionOrigin,
          changeKind: initialRevision,
        })

        const pathsChanged = yield* oralEditingService.changeOralQuestionPaths({
          question: { id: draft.questionId, categoryId },
          actorId: userId,
          pathIds: pathIds ?? (yield* oralDraftRepository.pathIdsWithCategory(categoryId)),
        })

        if (pathsChanged) {
          yield* staffActivityService.record({
            actorId: userId,
            operation: setOralQuestionPathsOperation,
            resourceId: draft.questionId,
          })
        }

        return draft
      }),
    ),
)
