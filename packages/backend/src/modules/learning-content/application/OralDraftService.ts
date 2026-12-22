import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  manualQuestionOrigin,
  type recalledQuestionOrigin,
} from '@inzpro/domain/modules/learning-content/question-draft'
import {
  initialRevision,
  type RevisionChangeKind,
} from '@inzpro/domain/modules/learning-content/question-revision'
import { setOralQuestionPathsOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { hasRichContent, RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { Context, Effect, Layer, Option } from 'effect'
import type { StaffWriteError } from '~api/modules/staff/application/errors.js'
import { StaffActivityService } from '~api/modules/staff/application/staff-activity.service.js'

import {
  MismatchedChangeKind,
  type UnknownContentAsset,
  type UnknownReferenceDocument,
  type UnavailableQuestionPath,
} from '../domain/errors.js'
import {
  UnknownOralCategory,
  type UnknownOralQuestion,
  type StaleOralDraft,
  UnverifiedOralDraft,
  InvalidOralDraftContent,
} from '../domain/oral-draft.errors.js'
import type { NewOralQuestionDraft, OralDraftRef } from '../domain/oral-draft.model.js'
import { ContentEditingService } from './content-editing.service.js'
import type { LearningContentReadError, LearningContentWriteError } from './errors.js'
import { OralDraftRepository } from './oral-draft.repository.js'
import { OralEditingService } from './oral-editing.service.js'

export class OralDraftService extends Context.Service<
  OralDraftService,
  {
    readonly create: (
      userId: UserId,
      question: NewOralQuestionDraft,
      origin: typeof manualQuestionOrigin | typeof recalledQuestionOrigin,
    ) => Effect.Effect<
      OralDraftRef,
      | LearningContentReadError
      | LearningContentWriteError
      | UnknownContentAsset
      | UnknownReferenceDocument
      | UnavailableQuestionPath
      | UnknownOralCategory
      | StaffWriteError
    >
    readonly open: (
      userId: UserId,
      questionId: OralQuestionId,
    ) => Effect.Effect<OralDraftRef, LearningContentWriteError | UnknownOralQuestion>
    readonly publish: (
      target: OralDraftRef,
      changeKind: Option.Option<RevisionChangeKind>,
    ) => Effect.Effect<
      void,
      | LearningContentWriteError
      | UnknownOralQuestion
      | StaleOralDraft
      | UnverifiedOralDraft
      | MismatchedChangeKind
      | InvalidOralDraftContent
    >
  }
>()('api/modules/learning-content/OralDraftService') {
  static readonly layer = Layer.effect(
    OralDraftService,
    Effect.gen(function* () {
      const contentEditingService = yield* ContentEditingService
      const oralEditingService = yield* OralEditingService
      const oralDraftRepository = yield* OralDraftRepository
      const staffActivityService = yield* StaffActivityService

      return OralDraftService.of({
        create: Effect.fn('OralDraftService.create')(function* (
          userId,
          { categoryId, pathIds, ...content },
          origin,
        ) {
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
            origin,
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
        open: Effect.fn('OralDraftService.open')(function* (userId, questionId) {
          const question = yield* oralEditingService.lockOralQuestion(questionId)

          const draft = Option.isSome(question.draft)
            ? {
                questionId,
                revisionId: question.draft.value.revisionId,
                version: question.draft.value.version,
              }
            : yield* oralDraftRepository.copyRevisionToDraft({
                questionId,
                sourceRevisionId: question.currentRevisionId,
                authorId: userId,
                origin: manualQuestionOrigin,
                changeKind: initialRevision,
              })

          return draft
        }),
        publish: Effect.fn('OralDraftService.publish')(function* (target, changeKind) {
          const question = yield* oralEditingService.lockOralQuestion(target.questionId)

          yield* oralEditingService.requireOpenOralDraft(question, target)

          if (!Option.exists(question.draft, draft => draft.verified)) {
            return yield* new UnverifiedOralDraft()
          }

          if (question.published !== Option.isSome(changeKind)) {
            return yield* new MismatchedChangeKind()
          }

          const content = yield* oralDraftRepository.publishableContent(target.revisionId)

          const valid = Option.exists(
            content,
            ({ body, answer }) =>
              Schema.is(RichContent)(body) &&
              hasRichContent(body) &&
              Schema.is(RichContent)(answer) &&
              hasRichContent(answer),
          )

          if (!valid) {
            return yield* new InvalidOralDraftContent()
          }

          yield* oralDraftRepository.publishDraft({
            questionId: target.questionId,
            revisionId: target.revisionId,
            changeKind: Option.getOrElse(changeKind, () => initialRevision),
          })
        }),
      })
    }),
  )
}
