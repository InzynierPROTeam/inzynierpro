import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  QuestionOrigin,
  QuestionPathChange,
} from '@inzpro/domain/modules/learning-content/question-draft'
import type { RecordedChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { AnyRichContent } from '@inzpro/rich-content/rich-content'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { DraftReview } from '../../domain/DraftReview.js'
import type {
  EditableWrittenQuestion,
  EssentialReference,
  ReferenceVerification,
  WrittenDraft,
  WrittenDraftContent,
  WrittenDraftRef,
} from '../../domain/QuestionDraft.js'
import type { RevisionPublication } from '../../domain/QuestionLifecycle.js'

export type RecordedPathChange = {
  readonly pathId: QualificationPathId
  readonly change: QuestionPathChange
}

export class WrittenQuestionRepository extends Context.Service<
  WrittenQuestionRepository,
  {
    readonly lockQuestion: (
      questionId: WrittenQuestionId,
    ) => Effect.Effect<Option.Option<EditableWrittenQuestion>, InfrastructureError>
    readonly revisionPublication: (
      questionId: WrittenQuestionId,
      revisionId: QuestionRevisionId,
    ) => Effect.Effect<Option.Option<RevisionPublication>, InfrastructureError>
    readonly createQuestion: (question: {
      readonly documentId: ReferenceDocumentId
      readonly authorId: UserId
      readonly content: WrittenDraftContent
      readonly origin: QuestionOrigin
      readonly changeKind: RecordedChangeKind
    }) => Effect.Effect<WrittenDraftRef, InfrastructureError>
    readonly copyRevisionToDraft: (copy: {
      readonly questionId: WrittenQuestionId
      readonly sourceRevisionId: QuestionRevisionId
      readonly authorId: UserId
      readonly origin: QuestionOrigin
    }) => Effect.Effect<WrittenDraftRef, InfrastructureError>
    readonly saveDraft: (
      revisionId: QuestionRevisionId,
      content: WrittenDraftContent,
    ) => Effect.Effect<WrittenDraft['version'], InfrastructureError>
    readonly essentialReferences: (
      revisionId: QuestionRevisionId,
    ) => Effect.Effect<ReadonlyArray<EssentialReference>, InfrastructureError>
    readonly recordReferenceVerification: (
      revisionId: QuestionRevisionId,
      verification: ReferenceVerification,
    ) => Effect.Effect<void, InfrastructureError>
    readonly recordVerification: (
      revisionId: QuestionRevisionId,
      verification: {
        readonly review: DraftReview
        readonly verifierId: UserId
        readonly verifiedAt: DateTime.Utc
        readonly expertReasoning: Option.Option<string>
      },
    ) => Effect.Effect<void, InfrastructureError>
    readonly publishableContent: (
      revisionId: QuestionRevisionId,
    ) => Effect.Effect<Option.Option<{ readonly explanation: AnyRichContent }>, InfrastructureError>
    readonly publishDraft: (publication: {
      readonly questionId: WrittenQuestionId
      readonly revisionId: QuestionRevisionId
      readonly changeKind: RecordedChangeKind
      readonly substantiveRevisionId: QuestionRevisionId
    }) => Effect.Effect<void, InfrastructureError>
    readonly discardDraft: (
      revisionId: QuestionRevisionId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly removeUnpublishedQuestion: (
      questionId: WrittenQuestionId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly withdrawRevision: (withdrawal: {
      readonly revisionId: QuestionRevisionId
      readonly reason: string
    }) => Effect.Effect<void, InfrastructureError>
    readonly pathIdsWithDocument: (
      documentId: ReferenceDocumentId,
    ) => Effect.Effect<ReadonlyArray<QualificationPathId>, InfrastructureError>
    readonly assignedPathIds: (
      questionId: WrittenQuestionId,
    ) => Effect.Effect<ReadonlyArray<QualificationPathId>, InfrastructureError>
    readonly assignPaths: (
      questionId: WrittenQuestionId,
      documentId: ReferenceDocumentId,
      pathIds: ReadonlyArray<QualificationPathId>,
    ) => Effect.Effect<void, InfrastructureError>
    readonly assignDocuments: (
      pathId: QualificationPathId,
      documentIds: ReadonlyArray<ReferenceDocumentId>,
    ) => Effect.Effect<ReadonlyArray<WrittenQuestionId>, InfrastructureError>
    readonly unassignPaths: (
      questionId: WrittenQuestionId,
      pathIds: ReadonlyArray<QualificationPathId>,
    ) => Effect.Effect<void, InfrastructureError>
    readonly addPathChanges: (changes: {
      readonly questionId: WrittenQuestionId
      readonly actorId: UserId
      readonly changedAt: DateTime.Utc
      readonly changes: ReadonlyArray<RecordedPathChange>
    }) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/learning-content/WrittenQuestionRepository') {}
