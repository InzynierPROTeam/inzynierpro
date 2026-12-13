import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { createWrittenQuestionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import { UnknownQuestionDocument } from '../domain/errors.js'
import type { NewWrittenQuestionDraft } from '../domain/written-draft.model.js'
import {
  changeQuestionPaths,
  changeContent,
  requireReferenceDocuments,
  requireStoredAssets,
} from './content-editing.service.js'
import { WrittenDraftRepository } from './written-draft.repository.js'

export const createWrittenQuestion = Effect.fn('LearningContent.createWrittenQuestion')(
  (userId: UserId, { documentId, pathIds, ...content }: NewWrittenQuestionDraft) =>
    changeContent(
      userId,
      contentEditPermission,
      createWrittenQuestionOperation,
      draft => draft.questionId,
      Effect.gen(function* () {
        const writtenDraftRepository = yield* WrittenDraftRepository

        if (!(yield* writtenDraftRepository.documentsExist([documentId]))) {
          return yield* new UnknownQuestionDocument()
        }

        yield* requireStoredAssets(content.explanation)
        yield* requireReferenceDocuments(content.references)

        const draft = yield* writtenDraftRepository.createQuestion({
          documentId,
          authorId: userId,
          content,
        })

        yield* changeQuestionPaths({
          question: { id: draft.questionId, documentId },
          actorId: userId,
          pathIds: pathIds ?? (yield* writtenDraftRepository.pathIdsWithDocument(documentId)),
        })

        return draft
      }),
    ),
)
