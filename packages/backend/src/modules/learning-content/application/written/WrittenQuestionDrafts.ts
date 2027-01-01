import type { UserId } from '@inzpro/domain/modules/identity/user'
import { addedPathChange } from '@inzpro/domain/modules/learning-content/question-draft'
import {
  manualQuestionOrigin,
  mcpQuestionOrigin,
  type QuestionOrigin,
} from '@inzpro/domain/modules/learning-content/question-draft'
import {
  initialRevision,
  type RevisionChangeKind,
} from '@inzpro/domain/modules/learning-content/question-revision'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { Context, DateTime, Effect, Layer, Option, Predicate } from 'effect'
import { ReferenceDocuments } from '~backend/modules/sources/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import * as ContentValidityPolicy from '../../domain/ContentValidityPolicy.js'
import {
  DraftAlreadyOpen,
  InvalidDraftContent,
  type MismatchedChangeKind,
  type OutdatedVerification,
  type StaleDraft,
  type UnavailableQuestionPath,
  type UnverifiedDraft,
} from '../../domain/LearningContentErrors.js'
import * as PathAssignmentPolicy from '../../domain/PathAssignmentPolicy.js'
import type {
  NewWrittenQuestionDraft,
  WrittenDraftContent,
  WrittenDraftRef,
} from '../../domain/QuestionDraft.js'
import { QuestionLifecycleCommand } from '../../domain/QuestionLifecycleDecider.js'
import * as QuestionLifecycleDecider from '../../domain/QuestionLifecycleDecider.js'
import { requireReferencedDocuments, requireStoredImages } from '../DraftContent.js'
import {
  type ContentImageNotFound,
  QuestionDocumentNotFound,
  type ReferencedDocumentNotFound,
  WrittenQuestionNotFound,
} from '../LearningContentApplicationErrors.js'
import { WrittenQuestionRepository } from '../ports/WrittenQuestionRepository.js'

export class WrittenQuestionDrafts extends Context.Service<
  WrittenQuestionDrafts,
  {
    readonly create: (
      actorId: UserId,
      question: NewWrittenQuestionDraft,
      origin: QuestionOrigin,
    ) => Effect.Effect<
      WrittenDraftRef,
      | InfrastructureError
      | ContentImageNotFound
      | ReferencedDocumentNotFound
      | UnavailableQuestionPath
      | QuestionDocumentNotFound
    >
    readonly revise: (
      actorId: UserId,
      questionId: WrittenQuestionId,
      content: WrittenDraftContent,
    ) => Effect.Effect<
      WrittenDraftRef & { readonly replacedRevisionId: QuestionRevisionId },
      | InfrastructureError
      | WrittenQuestionNotFound
      | DraftAlreadyOpen
      | UnavailableQuestionPath
      | ContentImageNotFound
      | ReferencedDocumentNotFound
    >
    readonly open: (
      actorId: UserId,
      questionId: WrittenQuestionId,
    ) => Effect.Effect<WrittenDraftRef, InfrastructureError | WrittenQuestionNotFound>
    readonly discard: (
      target: WrittenDraftRef,
    ) => Effect.Effect<
      { readonly questionRemoved: boolean },
      InfrastructureError | WrittenQuestionNotFound | StaleDraft
    >
    readonly publish: (
      target: WrittenDraftRef,
      changeKind: Option.Option<RevisionChangeKind>,
    ) => Effect.Effect<
      void,
      | InfrastructureError
      | WrittenQuestionNotFound
      | StaleDraft
      | UnverifiedDraft
      | OutdatedVerification
      | MismatchedChangeKind
      | InvalidDraftContent
    >
  }
>()('backend/learning-content/WrittenQuestionDrafts') {
  static readonly layer = Layer.effect(
    WrittenQuestionDrafts,
    Effect.gen(function* () {
      const writtenQuestionRepository = yield* WrittenQuestionRepository
      const referenceDocuments = yield* ReferenceDocuments
      const storedFiles = yield* StoredFiles

      return WrittenQuestionDrafts.of({
        create: Effect.fn('LearningContent.WrittenQuestionDrafts.create')(function* (
          actorId,
          { documentId, pathIds, ...content },
          origin,
        ) {
          if (!(yield* referenceDocuments.exist([documentId]))) {
            return yield* new QuestionDocumentNotFound()
          }

          yield* requireStoredImages(storedFiles, [content.explanation])
          yield* requireReferencedDocuments(referenceDocuments, content.references)

          const draft = yield* writtenQuestionRepository.createQuestion({
            documentId,
            authorId: actorId,
            content,
            origin,
            changeKind: initialRevision,
          })

          const available = yield* writtenQuestionRepository.pathIdsWithDocument(documentId)

          const { added } = yield* PathAssignmentPolicy.pathChanges({
            chosen: pathIds ?? available,
            available,
            assigned: [],
          })

          yield* PathAssignmentPolicy.requireAssignedImportance(content.classification, added)

          if (added.length > 0) {
            yield* writtenQuestionRepository.assignPaths(draft.questionId, documentId, added)
            yield* writtenQuestionRepository.addPathChanges({
              questionId: draft.questionId,
              actorId,
              changedAt: yield* DateTime.now,
              changes: added.map(pathId => ({ pathId, change: addedPathChange })),
            })
          }

          return draft
        }),

        revise: Effect.fn('LearningContent.WrittenQuestionDrafts.revise')(
          function* (actorId, questionId, content) {
            const found = yield* writtenQuestionRepository.lockQuestion(questionId)

            if (Option.isNone(found)) {
              return yield* new WrittenQuestionNotFound()
            }

            const { currentRevisionId, draft } = found.value

            if (Option.isSome(draft)) {
              return yield* new DraftAlreadyOpen()
            }

            yield* requireStoredImages(storedFiles, [content.explanation])
            yield* requireReferencedDocuments(referenceDocuments, content.references)

            if (content.classification?.importance.length) {
              yield* PathAssignmentPolicy.requireAssignedImportance(
                content.classification,
                yield* writtenQuestionRepository.assignedPathIds(questionId),
              )
            }

            const copy = yield* writtenQuestionRepository.copyRevisionToDraft({
              questionId,
              sourceRevisionId: currentRevisionId,
              authorId: actorId,
              origin: mcpQuestionOrigin,
            })

            return {
              ...copy,
              version: yield* writtenQuestionRepository.saveDraft(copy.revisionId, content),
              replacedRevisionId: currentRevisionId,
            }
          },
        ),

        open: Effect.fn('LearningContent.WrittenQuestionDrafts.open')(
          function* (actorId, questionId) {
            const found = yield* writtenQuestionRepository.lockQuestion(questionId)

            if (Option.isNone(found)) {
              return yield* new WrittenQuestionNotFound()
            }

            const question = found.value

            const [event] = yield* QuestionLifecycleDecider.decide(
              question,
              QuestionLifecycleCommand.OpenDraft(),
            )

            if (Predicate.isTagged('DraftResumed')(event)) {
              return { questionId, ...event.draft }
            }

            return yield* writtenQuestionRepository.copyRevisionToDraft({
              questionId,
              sourceRevisionId: event.sourceRevisionId,
              authorId: actorId,
              origin: manualQuestionOrigin,
            })
          },
        ),

        discard: Effect.fn('LearningContent.WrittenQuestionDrafts.discard')(function* (target) {
          const found = yield* writtenQuestionRepository.lockQuestion(target.questionId)

          if (Option.isNone(found)) {
            return yield* new WrittenQuestionNotFound()
          }

          const question = found.value

          yield* QuestionLifecycleDecider.decide(
            question,
            QuestionLifecycleCommand.DiscardDraft(target),
          )

          if (question.published) {
            yield* writtenQuestionRepository.discardDraft(target.revisionId)
          } else {
            yield* writtenQuestionRepository.removeUnpublishedQuestion(target.questionId)
          }

          return { questionRemoved: !question.published }
        }),

        publish: Effect.fn('LearningContent.WrittenQuestionDrafts.publish')(
          function* (target, changeKind) {
            const found = yield* writtenQuestionRepository.lockQuestion(target.questionId)

            if (Option.isNone(found)) {
              return yield* new WrittenQuestionNotFound()
            }

            const question = found.value

            const [published] = yield* QuestionLifecycleDecider.decide(
              question,
              QuestionLifecycleCommand.PublishDraft({
                ...target,
                changeKind,
                essential: yield* writtenQuestionRepository.essentialReferences(target.revisionId),
              }),
            )

            const content = yield* writtenQuestionRepository.publishableContent(
              published.revisionId,
            )

            if (!Option.exists(content, ContentValidityPolicy.isPublishableWrittenContent)) {
              return yield* new InvalidDraftContent()
            }

            yield* writtenQuestionRepository.publishDraft({
              questionId: target.questionId,
              revisionId: published.revisionId,
              changeKind: published.changeKind,
              substantiveRevisionId: QuestionLifecycleDecider.evolve(question, published)
                .substantiveRevisionId,
            })
          },
        ),
      })
    }),
  )
}
