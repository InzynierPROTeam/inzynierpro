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
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  EditableKnowledgeCheck,
  KnowledgeCheckDraftContent,
  KnowledgeCheckDraftRef,
} from '../domain/KnowledgeCheckDraftModel.js'

export class KnowledgeCheckDraftRepository extends Context.Service<
  KnowledgeCheckDraftRepository,
  {
    readonly lockCheck: (
      questionId: OralQuestionId,
      checkId: OralKnowledgeCheckId,
    ) => Effect.Effect<Option.Option<EditableKnowledgeCheck>, InfrastructureError>
    readonly createCheck: (check: {
      readonly questionId: OralQuestionId
      readonly oralRevisionId: OralRevisionId
      readonly authorId: UserId
      readonly content: KnowledgeCheckDraftContent
      readonly origin: typeof manualQuestionOrigin
    }) => Effect.Effect<KnowledgeCheckDraftRef, InfrastructureError>
    readonly publishableContent: (revisionId: OralKnowledgeCheckRevisionId) => Effect.Effect<
      Option.Option<{
        readonly explanation: AnyRichContent
        readonly format: KnowledgeCheckDraftContent['format']
        readonly options: KnowledgeCheckDraftContent['options']
      }>,
      InfrastructureError
    >
    readonly copyRevision: (copy: {
      readonly checkId: OralKnowledgeCheckId
      readonly sourceRevisionId: OralKnowledgeCheckRevisionId
      readonly oralRevisionId: OralRevisionId
      readonly authorId: UserId
    }) => Effect.Effect<
      { readonly revisionId: OralKnowledgeCheckRevisionId; readonly version: QuestionDraftVersion },
      InfrastructureError
    >
    readonly saveDraft: (draft: {
      readonly revisionId: OralKnowledgeCheckRevisionId
      readonly oralRevisionId: OralRevisionId
      readonly content: KnowledgeCheckDraftContent
    }) => Effect.Effect<QuestionDraftVersion, InfrastructureError>
    readonly discardDraft: (
      revisionId: OralKnowledgeCheckRevisionId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly removeUnpublishedCheck: (
      checkId: OralKnowledgeCheckId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly withdrawRevision: (withdrawal: {
      readonly revisionId: OralKnowledgeCheckRevisionId
      readonly reason: string
    }) => Effect.Effect<void, InfrastructureError>
    readonly publishDraft: (publication: {
      readonly checkId: OralKnowledgeCheckId
      readonly revisionId: OralKnowledgeCheckRevisionId
      readonly oralRevisionId: OralRevisionId
    }) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/learning-content/KnowledgeCheckDraftRepository') {}
