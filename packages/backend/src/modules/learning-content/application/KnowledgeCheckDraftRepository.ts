import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralKnowledgeCheckId,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type {
  QuestionDraftVersion,
  manualQuestionOrigin,
} from '@inzpro/domain/modules/learning-content/question-draft'
import type { AnyRichContent } from '@inzpro/rich-content/rich-content'
import { Context, type Effect, type Option } from 'effect'

import type {
  EditableKnowledgeCheck,
  KnowledgeCheckDraftContent,
  KnowledgeCheckDraftRef,
} from '../domain/knowledge-check-draft.model.js'
import type { LearningContentWriteError } from './errors.js'

export class KnowledgeCheckDraftRepository extends Context.Service<
  KnowledgeCheckDraftRepository,
  {
    readonly lockCheck: (
      questionId: OralQuestionId,
      checkId: OralKnowledgeCheckId,
    ) => Effect.Effect<Option.Option<EditableKnowledgeCheck>, LearningContentWriteError>
    readonly createCheck: (check: {
      readonly questionId: OralQuestionId
      readonly oralRevisionId: OralRevisionId
      readonly authorId: UserId
      readonly content: KnowledgeCheckDraftContent
      readonly origin: typeof manualQuestionOrigin
    }) => Effect.Effect<KnowledgeCheckDraftRef, LearningContentWriteError>
    readonly publishableContent: (revisionId: OralKnowledgeCheckRevisionId) => Effect.Effect<
      Option.Option<{
        readonly explanation: AnyRichContent
        readonly format: KnowledgeCheckDraftContent['format']
        readonly options: KnowledgeCheckDraftContent['options']
      }>,
      LearningContentWriteError
    >
    readonly copyRevision: (copy: {
      readonly checkId: OralKnowledgeCheckId
      readonly sourceRevisionId: OralKnowledgeCheckRevisionId
      readonly oralRevisionId: OralRevisionId
      readonly authorId: UserId
    }) => Effect.Effect<
      { readonly revisionId: OralKnowledgeCheckRevisionId; readonly version: QuestionDraftVersion },
      LearningContentWriteError
    >
    readonly saveDraft: (draft: {
      readonly revisionId: OralKnowledgeCheckRevisionId
      readonly oralRevisionId: OralRevisionId
      readonly content: KnowledgeCheckDraftContent
    }) => Effect.Effect<QuestionDraftVersion, LearningContentWriteError>
    readonly discardDraft: (
      revisionId: OralKnowledgeCheckRevisionId,
    ) => Effect.Effect<void, LearningContentWriteError>
    readonly removeUnpublishedCheck: (
      checkId: OralKnowledgeCheckId,
    ) => Effect.Effect<void, LearningContentWriteError>
    readonly withdrawRevision: (withdrawal: {
      readonly revisionId: OralKnowledgeCheckRevisionId
      readonly reason: string
    }) => Effect.Effect<void, LearningContentWriteError>
    readonly publishDraft: (publication: {
      readonly checkId: OralKnowledgeCheckId
      readonly revisionId: OralKnowledgeCheckRevisionId
      readonly oralRevisionId: OralRevisionId
    }) => Effect.Effect<void, LearningContentWriteError>
  }
>()('api/modules/learning-content/KnowledgeCheckDraftRepository') {}
