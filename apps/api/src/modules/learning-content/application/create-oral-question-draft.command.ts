import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { manualQuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import { initialRevision } from '@inzpro/domain/modules/learning-content/question-revision'
import {
  createOralQuestionOperation,
  setOralQuestionPathsOperation,
} from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { recordStaffActivity } from '~api/modules/staff/application/staff-activity.service.js'

import { UnknownOralCategory } from '../domain/oral-draft.errors.js'
import type { NewOralQuestionDraft } from '../domain/oral-draft.model.js'
import {
  changeContent,
  requireReferenceDocuments,
  requireStoredAssets,
} from './content-editing.service.js'
import { OralDraftRepository } from './oral-draft.repository.js'
import { changeOralQuestionPaths } from './oral-editing.service.js'

export const createOralQuestionDraft = Effect.fn('LearningContent.createOralQuestionDraft')(
  (userId: UserId, { categoryId, pathIds, ...content }: NewOralQuestionDraft) =>
    changeContent(
      userId,
      contentEditPermission,
      createOralQuestionOperation,
      draft => draft.questionId,
      Effect.gen(function* () {
        const oralDraftRepository = yield* OralDraftRepository

        if (!(yield* oralDraftRepository.lockCategory(categoryId))) {
          return yield* new UnknownOralCategory()
        }

        yield* requireStoredAssets(content.body)
        yield* requireStoredAssets(content.answer)
        yield* requireReferenceDocuments(content.references)

        const draft = yield* oralDraftRepository.createQuestion({
          categoryId,
          authorId: userId,
          content,
          origin: manualQuestionOrigin,
          changeKind: initialRevision,
        })

        const pathsChanged = yield* changeOralQuestionPaths({
          question: { id: draft.questionId, categoryId },
          actorId: userId,
          pathIds: pathIds ?? (yield* oralDraftRepository.pathIdsWithCategory(categoryId)),
        })

        if (pathsChanged) {
          yield* recordStaffActivity({
            actorId: userId,
            operation: setOralQuestionPathsOperation,
            resourceId: draft.questionId,
          })
        }

        return draft
      }),
    ),
)
