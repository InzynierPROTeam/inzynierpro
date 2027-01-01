import type { UserId } from '@inzpro/domain/modules/identity/user'
import { pathAddedStructureChange } from '@inzpro/domain/modules/learning-content/oral-question'
import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import {
  manualQuestionOrigin,
  mcpQuestionOrigin,
  type QuestionOrigin,
} from '@inzpro/domain/modules/learning-content/question-draft'
import {
  initialRevision,
  type RevisionChangeKind,
} from '@inzpro/domain/modules/learning-content/question-revision'
import { setOralQuestionPathsOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Context, DateTime, Effect, Layer, Option, Predicate } from 'effect'
import { ReferenceDocuments } from '~backend/modules/sources/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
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
  NewOralQuestionDraft,
  OralDraftContent,
  OralDraftRef,
} from '../../domain/QuestionDraft.js'
import { QuestionLifecycleCommand } from '../../domain/QuestionLifecycleDecider.js'
import * as QuestionLifecycleDecider from '../../domain/QuestionLifecycleDecider.js'
import { requireReferencedDocuments, requireStoredImages } from '../DraftContent.js'
import {
  type ContentImageNotFound,
  OralCategoryNotFound,
  type ReferencedDocumentNotFound,
  OralQuestionNotFound,
} from '../LearningContentApplicationErrors.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'
import { OralQuestionStructureRepository } from '../ports/OralQuestionStructureRepository.js'

export class OralQuestionDrafts extends Context.Service<
  OralQuestionDrafts,
  {
    readonly create: (
      actorId: UserId,
      question: NewOralQuestionDraft,
      origin: QuestionOrigin,
    ) => Effect.Effect<
      OralDraftRef,
      | InfrastructureError
      | ContentImageNotFound
      | ReferencedDocumentNotFound
      | UnavailableQuestionPath
      | OralCategoryNotFound
    >
    readonly revise: (
      actorId: UserId,
      questionId: OralQuestionId,
      content: OralDraftContent,
    ) => Effect.Effect<
      OralDraftRef & { readonly replacedRevisionId: OralRevisionId },
      | InfrastructureError
      | OralQuestionNotFound
      | DraftAlreadyOpen
      | UnavailableQuestionPath
      | ContentImageNotFound
      | ReferencedDocumentNotFound
    >
    readonly open: (
      actorId: UserId,
      questionId: OralQuestionId,
    ) => Effect.Effect<OralDraftRef, InfrastructureError | OralQuestionNotFound>
    readonly discard: (
      target: OralDraftRef,
    ) => Effect.Effect<
      { readonly questionRemoved: boolean },
      InfrastructureError | OralQuestionNotFound | StaleDraft
    >
    readonly publish: (
      target: OralDraftRef,
      changeKind: Option.Option<RevisionChangeKind>,
    ) => Effect.Effect<
      void,
      | InfrastructureError
      | OralQuestionNotFound
      | StaleDraft
      | UnverifiedDraft
      | OutdatedVerification
      | MismatchedChangeKind
      | InvalidDraftContent
    >
  }
>()('backend/learning-content/OralQuestionDrafts') {
  static readonly layer = Layer.effect(
    OralQuestionDrafts,
    Effect.gen(function* () {
      const oralQuestionRepository = yield* OralQuestionRepository
      const oralQuestionStructureRepository = yield* OralQuestionStructureRepository
      const referenceDocuments = yield* ReferenceDocuments
      const storedFiles = yield* StoredFiles
      const staffChanges = yield* StaffChanges

      return OralQuestionDrafts.of({
        create: Effect.fn('LearningContent.OralQuestionDrafts.create')(function* (
          actorId,
          { categoryId, subcategoryId, pathIds, ...content },
          origin,
        ) {
          if (!(yield* oralQuestionStructureRepository.lockCategory(categoryId))) {
            return yield* new OralCategoryNotFound()
          }

          if (
            subcategoryId &&
            !(yield* oralQuestionStructureRepository.hasChild(categoryId, subcategoryId))
          ) {
            return yield* new OralCategoryNotFound()
          }

          yield* requireStoredImages(storedFiles, [
            content.body,
            content.answer,
            ...(content.expansion ? [content.expansion] : []),
          ])
          yield* requireReferencedDocuments(referenceDocuments, content.references)

          const draft = yield* oralQuestionRepository.createQuestion({
            categoryId,
            subcategoryId,
            authorId: actorId,
            content,
            origin,
            changeKind: initialRevision,
          })

          const available = yield* oralQuestionStructureRepository.pathIdsWithCategory(categoryId)

          const { added } = yield* PathAssignmentPolicy.pathChanges({
            chosen: pathIds ?? available,
            available,
            assigned: [],
          })

          yield* PathAssignmentPolicy.requireAssignedImportance(content.classification, added)

          if (added.length > 0) {
            const changedAt = yield* DateTime.now
            yield* oralQuestionStructureRepository.assignPaths(draft.questionId, categoryId, added)

            for (const { name } of yield* oralQuestionStructureRepository.pathNames(added)) {
              yield* oralQuestionStructureRepository.addStructureChange({
                questionId: draft.questionId,
                actorId,
                changedAt,
                kind: pathAddedStructureChange,
                label: name,
              })
            }

            yield* staffChanges.record({
              actorId,
              operation: setOralQuestionPathsOperation,
              resourceId: draft.questionId,
            })
          }

          return draft
        }),

        revise: Effect.fn('LearningContent.OralQuestionDrafts.revise')(
          function* (actorId, questionId, content) {
            const found = yield* oralQuestionRepository.lockQuestion(questionId)

            if (Option.isNone(found)) {
              return yield* new OralQuestionNotFound()
            }

            const { currentRevisionId, draft } = found.value

            if (Option.isSome(draft)) {
              return yield* new DraftAlreadyOpen()
            }

            yield* requireStoredImages(storedFiles, [
              content.body,
              content.answer,
              ...(content.expansion ? [content.expansion] : []),
            ])
            yield* requireReferencedDocuments(referenceDocuments, content.references)

            if (content.classification?.importance.length) {
              yield* PathAssignmentPolicy.requireAssignedImportance(
                content.classification,
                yield* oralQuestionStructureRepository.assignedPathIds(questionId),
              )
            }

            const copy = yield* oralQuestionRepository.copyRevisionToDraft({
              questionId,
              sourceRevisionId: currentRevisionId,
              authorId: actorId,
              origin: mcpQuestionOrigin,
            })

            return {
              ...copy,
              version: yield* oralQuestionRepository.saveDraft(copy.revisionId, content),
              replacedRevisionId: currentRevisionId,
            }
          },
        ),

        open: Effect.fn('LearningContent.OralQuestionDrafts.open')(function* (actorId, questionId) {
          const found = yield* oralQuestionRepository.lockQuestion(questionId)

          if (Option.isNone(found)) {
            return yield* new OralQuestionNotFound()
          }

          const question = found.value

          const [event] = yield* QuestionLifecycleDecider.decide(
            question,
            QuestionLifecycleCommand.OpenDraft(),
          )

          if (Predicate.isTagged('DraftResumed')(event)) {
            return { questionId, ...event.draft }
          }

          return yield* oralQuestionRepository.copyRevisionToDraft({
            questionId,
            sourceRevisionId: event.sourceRevisionId,
            authorId: actorId,
            origin: manualQuestionOrigin,
          })
        }),

        discard: Effect.fn('LearningContent.OralQuestionDrafts.discard')(function* (target) {
          const found = yield* oralQuestionRepository.lockQuestion(target.questionId)

          if (Option.isNone(found)) {
            return yield* new OralQuestionNotFound()
          }

          const question = found.value

          yield* QuestionLifecycleDecider.decide(
            question,
            QuestionLifecycleCommand.DiscardDraft(target),
          )

          if (question.published) {
            yield* oralQuestionRepository.discardDraft(target.revisionId)
          } else {
            yield* oralQuestionRepository.removeUnpublishedQuestion(target.questionId)
          }

          return { questionRemoved: !question.published }
        }),

        publish: Effect.fn('LearningContent.OralQuestionDrafts.publish')(
          function* (target, changeKind) {
            const found = yield* oralQuestionRepository.lockQuestion(target.questionId)

            if (Option.isNone(found)) {
              return yield* new OralQuestionNotFound()
            }

            const question = found.value

            const [published] = yield* QuestionLifecycleDecider.decide(
              question,
              QuestionLifecycleCommand.PublishDraft({
                ...target,
                changeKind,
                essential: yield* oralQuestionRepository.essentialReferences(target.revisionId),
              }),
            )

            const content = yield* oralQuestionRepository.publishableContent(published.revisionId)

            if (!Option.exists(content, ContentValidityPolicy.isPublishableOralContent)) {
              return yield* new InvalidDraftContent()
            }

            yield* oralQuestionRepository.publishDraft({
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
