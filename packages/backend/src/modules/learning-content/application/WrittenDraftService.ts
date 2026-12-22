import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  manualQuestionOrigin,
  type recalledQuestionOrigin,
} from '@inzpro/domain/modules/learning-content/question-draft'
import {
  initialRevision,
  type RevisionChangeKind,
} from '@inzpro/domain/modules/learning-content/question-revision'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Context, Effect, Layer, Option } from 'effect'

import {
  MismatchedChangeKind,
  type UnknownContentAsset,
  type UnknownReferenceDocument,
  type UnavailableQuestionPath,
} from '../domain/errors.js'
import {
  UnknownQuestionDocument,
  type UnknownWrittenQuestion,
  type StaleWrittenDraft,
  UnverifiedWrittenDraft,
} from '../domain/written-draft.errors.js'
import type { NewWrittenQuestionDraft, WrittenDraftRef } from '../domain/written-draft.model.js'
import { ContentEditingService } from './content-editing.service.js'
import type { LearningContentReadError, LearningContentWriteError } from './errors.js'
import { ReferenceDocumentReader } from './reference-document.reader.js'
import { WrittenDraftRepository } from './written-draft.repository.js'
import { WrittenEditingService } from './written-editing.service.js'

export class WrittenDraftService extends Context.Service<
  WrittenDraftService,
  {
    readonly create: (
      userId: UserId,
      question: NewWrittenQuestionDraft,
      origin: typeof manualQuestionOrigin | typeof recalledQuestionOrigin,
    ) => Effect.Effect<
      WrittenDraftRef,
      | LearningContentReadError
      | LearningContentWriteError
      | UnknownContentAsset
      | UnknownReferenceDocument
      | UnavailableQuestionPath
      | UnknownQuestionDocument
    >
    readonly open: (
      userId: UserId,
      questionId: WrittenQuestionId,
    ) => Effect.Effect<WrittenDraftRef, LearningContentWriteError | UnknownWrittenQuestion>
    readonly publish: (
      target: WrittenDraftRef,
      changeKind: Option.Option<RevisionChangeKind>,
    ) => Effect.Effect<
      void,
      | LearningContentWriteError
      | UnknownWrittenQuestion
      | StaleWrittenDraft
      | UnverifiedWrittenDraft
      | MismatchedChangeKind
    >
  }
>()('api/modules/learning-content/WrittenDraftService') {
  static readonly layer = Layer.effect(
    WrittenDraftService,
    Effect.gen(function* () {
      const contentEditingService = yield* ContentEditingService
      const writtenEditingService = yield* WrittenEditingService
      const writtenDraftRepository = yield* WrittenDraftRepository
      const referenceDocumentReader = yield* ReferenceDocumentReader

      return WrittenDraftService.of({
        create: Effect.fn('WrittenDraftService.create')(function* (
          userId,
          { documentId, pathIds, ...content },
          origin,
        ) {
          if (!(yield* referenceDocumentReader.documentsExist([documentId]))) {
            return yield* new UnknownQuestionDocument()
          }

          yield* contentEditingService.requireStoredAssets(content.explanation)
          yield* contentEditingService.requireReferenceDocuments(content.references)

          const draft = yield* writtenDraftRepository.createQuestion({
            documentId,
            authorId: userId,
            content,
            origin,
            changeKind: initialRevision,
          })

          yield* writtenEditingService.changeWrittenQuestionPaths({
            question: { id: draft.questionId, documentId },
            actorId: userId,
            pathIds: pathIds ?? (yield* writtenDraftRepository.pathIdsWithDocument(documentId)),
          })

          return draft
        }),
        open: Effect.fn('WrittenDraftService.open')(function* (userId, questionId) {
          const question = yield* writtenEditingService.lockWrittenQuestion(questionId)

          const draft = Option.isSome(question.draft)
            ? {
                questionId,
                revisionId: question.draft.value.revisionId,
                version: question.draft.value.version,
              }
            : yield* writtenDraftRepository.copyRevisionToDraft({
                questionId,
                sourceRevisionId: question.currentRevisionId,
                authorId: userId,
                origin: manualQuestionOrigin,
              })

          return draft
        }),
        publish: Effect.fn('WrittenDraftService.publish')(function* (target, changeKind) {
          const question = yield* writtenEditingService.lockWrittenQuestion(target.questionId)

          yield* writtenEditingService.requireOpenWrittenDraft(question, target)

          if (!Option.exists(question.draft, draft => draft.verified)) {
            return yield* new UnverifiedWrittenDraft()
          }

          if (question.published !== Option.isSome(changeKind)) {
            return yield* new MismatchedChangeKind()
          }

          yield* writtenDraftRepository.publishDraft({
            questionId: target.questionId,
            revisionId: target.revisionId,
            changeKind: Option.getOrElse(changeKind, () => initialRevision),
          })
        }),
      })
    }),
  )
}
