import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type { OralSubcategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import type { RecordedChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import type { AnyRichContent } from '@inzpro/rich-content/rich-content'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { DraftReview } from '../../domain/DraftReview.js'
import type {
  EditableOralQuestion,
  EssentialReference,
  OralDraft,
  OralDraftContent,
  OralDraftRef,
  ReferenceVerification,
} from '../../domain/QuestionDraft.js'
import type { RevisionPublication } from '../../domain/QuestionLifecycle.js'

export class OralQuestionRepository extends Context.Service<
  OralQuestionRepository,
  {
    readonly lockQuestion: (
      questionId: OralQuestionId,
    ) => Effect.Effect<Option.Option<EditableOralQuestion>, InfrastructureError>
    readonly revisionPublication: (
      questionId: OralQuestionId,
      revisionId: OralRevisionId,
    ) => Effect.Effect<Option.Option<RevisionPublication>, InfrastructureError>
    readonly createQuestion: (question: {
      readonly categoryId: OralQuestionCategoryId
      readonly subcategoryId?: OralSubcategoryId | undefined
      readonly authorId: UserId
      readonly content: OralDraftContent
      readonly origin: QuestionOrigin
      readonly changeKind: RecordedChangeKind
    }) => Effect.Effect<OralDraftRef, InfrastructureError>
    readonly copyRevisionToDraft: (copy: {
      readonly questionId: OralQuestionId
      readonly sourceRevisionId: OralRevisionId
      readonly authorId: UserId
      readonly origin: QuestionOrigin
    }) => Effect.Effect<OralDraftRef, InfrastructureError>
    readonly saveDraft: (
      revisionId: OralRevisionId,
      content: OralDraftContent,
    ) => Effect.Effect<OralDraft['version'], InfrastructureError>
    readonly essentialReferences: (
      revisionId: OralRevisionId,
    ) => Effect.Effect<ReadonlyArray<EssentialReference>, InfrastructureError>
    readonly recordReferenceVerification: (
      revisionId: OralRevisionId,
      verification: ReferenceVerification,
    ) => Effect.Effect<void, InfrastructureError>
    readonly recordVerification: (
      revisionId: OralRevisionId,
      verification: {
        readonly review: DraftReview
        readonly verifierId: UserId
        readonly verifiedAt: DateTime.Utc
        readonly expertReasoning: Option.Option<string>
      },
    ) => Effect.Effect<void, InfrastructureError>
    readonly publishableContent: (revisionId: OralRevisionId) => Effect.Effect<
      Option.Option<{
        readonly body: AnyRichContent
        readonly answer: AnyRichContent
        readonly expansion?: Option.Option<AnyRichContent>
      }>,
      InfrastructureError
    >
    readonly publishDraft: (publication: {
      readonly questionId: OralQuestionId
      readonly revisionId: OralRevisionId
      readonly changeKind: RecordedChangeKind
      readonly substantiveRevisionId: OralRevisionId
    }) => Effect.Effect<void, InfrastructureError>
    readonly discardDraft: (revisionId: OralRevisionId) => Effect.Effect<void, InfrastructureError>
    readonly removeUnpublishedQuestion: (
      questionId: OralQuestionId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly withdrawRevision: (withdrawal: {
      readonly revisionId: OralRevisionId
      readonly reason: string
    }) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/learning-content/OralQuestionRepository') {}
