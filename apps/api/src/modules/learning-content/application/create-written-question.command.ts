import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { manualQuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import { initialRevision } from '@inzpro/domain/modules/learning-content/question-revision'
import { createWrittenQuestionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'

import { UnknownQuestionDocument } from '../domain/written-draft.errors.js'
import type { NewWrittenQuestionDraft } from '../domain/written-draft.model.js'
import { ContentEditingService } from './content-editing.service.js'
import { changeContent } from './content-editing.transaction.js'
import { ReferenceDocumentReader } from './reference-document.reader.js'
import { WrittenDraftRepository } from './written-draft.repository.js'
import { WrittenEditingService } from './written-editing.service.js'

export const createWrittenQuestion = Effect.fn('LearningContent.createWrittenQuestion')(
  (userId: UserId, { documentId, pathIds, ...content }: NewWrittenQuestionDraft) =>
    changeContent(
      userId,
      contentEditPermission,
      createWrittenQuestionOperation,
      draft => draft.questionId,
      Effect.gen(function* () {
        const contentEditingService = yield* ContentEditingService
        const writtenEditingService = yield* WrittenEditingService

        const writtenDraftRepository = yield* WrittenDraftRepository

        const referenceDocumentReader = yield* ReferenceDocumentReader

        if (!(yield* referenceDocumentReader.documentsExist([documentId]))) {
          return yield* new UnknownQuestionDocument()
        }

        yield* contentEditingService.requireStoredAssets(content.explanation)
        yield* contentEditingService.requireReferenceDocuments(content.references)

        const draft = yield* writtenDraftRepository.createQuestion({
          documentId,
          authorId: userId,
          content,
          origin: manualQuestionOrigin,
          changeKind: initialRevision,
        })

        yield* writtenEditingService.changeWrittenQuestionPaths({
          question: { id: draft.questionId, documentId },
          actorId: userId,
          pathIds: pathIds ?? (yield* writtenDraftRepository.pathIdsWithDocument(documentId)),
        })

        return draft
      }),
    ),
)
