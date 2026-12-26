import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  KnowledgeCheckFormat,
  OralKnowledgeCheckId,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type { QuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import type { AnyRichContent } from '@inzpro/rich-content/rich-content'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  KnowledgeCheck,
  KnowledgeCheckDraft,
  KnowledgeCheckDraftContent,
  KnowledgeCheckDraftRef,
} from '../../domain/knowledge-check/KnowledgeCheck.js'
import type { RevisionPublication } from '../../domain/QuestionLifecycle.js'

export class KnowledgeCheckRepository extends Context.Service<
  KnowledgeCheckRepository,
  {
    readonly lockCheck: (
      questionId: OralQuestionId,
      checkId: OralKnowledgeCheckId,
    ) => Effect.Effect<Option.Option<KnowledgeCheck>, InfrastructureError>
    readonly revisionPublication: (
      checkId: OralKnowledgeCheckId,
      revisionId: OralKnowledgeCheckRevisionId,
    ) => Effect.Effect<Option.Option<RevisionPublication>, InfrastructureError>
    readonly createCheck: (check: {
      readonly questionId: OralQuestionId
      readonly oralRevisionId: OralRevisionId
      readonly authorId: UserId
      readonly content: KnowledgeCheckDraftContent
      readonly origin: QuestionOrigin
    }) => Effect.Effect<KnowledgeCheckDraftRef, InfrastructureError>
    readonly copyRevision: (copy: {
      readonly checkId: OralKnowledgeCheckId
      readonly sourceRevisionId: OralKnowledgeCheckRevisionId
      readonly oralRevisionId: OralRevisionId
      readonly authorId: UserId
    }) => Effect.Effect<KnowledgeCheckDraft, InfrastructureError>
    readonly saveDraft: (draft: {
      readonly revisionId: OralKnowledgeCheckRevisionId
      readonly oralRevisionId: OralRevisionId
      readonly content: KnowledgeCheckDraftContent
    }) => Effect.Effect<KnowledgeCheckDraft['version'], InfrastructureError>
    readonly publishableContent: (revisionId: OralKnowledgeCheckRevisionId) => Effect.Effect<
      Option.Option<{
        readonly format: KnowledgeCheckFormat
        readonly options: ReadonlyArray<{ readonly text: string; readonly isCorrect: boolean }>
        readonly explanation: AnyRichContent
      }>,
      InfrastructureError
    >
    readonly publishDraft: (publication: {
      readonly checkId: OralKnowledgeCheckId
      readonly revisionId: OralKnowledgeCheckRevisionId
      readonly oralRevisionId: OralRevisionId
    }) => Effect.Effect<void, InfrastructureError>
    readonly discardDraft: (
      revisionId: OralKnowledgeCheckRevisionId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly removeCheck: (
      checkId: OralKnowledgeCheckId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly withdrawRevision: (withdrawal: {
      readonly revisionId: OralKnowledgeCheckRevisionId
      readonly reason: string
    }) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/learning-content/KnowledgeCheckRepository') {}
