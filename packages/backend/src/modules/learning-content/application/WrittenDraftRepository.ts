import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  QuestionDraftVersion,
  QuestionPathChange,
  manualQuestionOrigin,
  recalledQuestionOrigin,
} from '@inzpro/domain/modules/learning-content/question-draft'
import type {
  RecordedChangeKind,
  initialRevision,
} from '@inzpro/domain/modules/learning-content/question-revision'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type {
  EssentialReference,
  ReferenceVerification,
} from '~backend/modules/learning-content/domain/QuestionDraftModel.js'
import type {
  EditableWrittenQuestion,
  WrittenDraftContent,
  WrittenDraftRef,
} from '~backend/modules/learning-content/domain/WrittenDraftModel.js'

import type { LearningContentWriteError } from './Errors.js'

export type RecordedPathChange = {
  readonly pathId: QualificationPathId
  readonly change: QuestionPathChange
}

export class WrittenDraftRepository extends Context.Service<
  WrittenDraftRepository,
  {
    readonly lockQuestion: (
      questionId: WrittenQuestionId,
    ) => Effect.Effect<Option.Option<EditableWrittenQuestion>, LearningContentWriteError>
    readonly pathIdsWithDocument: (
      documentId: ReferenceDocumentId,
    ) => Effect.Effect<ReadonlyArray<QualificationPathId>, LearningContentWriteError>
    readonly assignedPathIds: (
      questionId: WrittenQuestionId,
    ) => Effect.Effect<ReadonlyArray<QualificationPathId>, LearningContentWriteError>
    readonly createQuestion: (question: {
      readonly documentId: ReferenceDocumentId
      readonly authorId: UserId
      readonly content: WrittenDraftContent
      readonly origin: typeof manualQuestionOrigin | typeof recalledQuestionOrigin
      readonly changeKind: typeof initialRevision
    }) => Effect.Effect<WrittenDraftRef, LearningContentWriteError>
    readonly copyRevisionToDraft: (copy: {
      readonly questionId: WrittenQuestionId
      readonly sourceRevisionId: QuestionRevisionId
      readonly authorId: UserId
      readonly origin: typeof manualQuestionOrigin
    }) => Effect.Effect<WrittenDraftRef, LearningContentWriteError>
    readonly saveDraft: (
      revisionId: QuestionRevisionId,
      content: WrittenDraftContent,
    ) => Effect.Effect<QuestionDraftVersion, LearningContentWriteError>
    readonly essentialReferences: (
      revisionId: QuestionRevisionId,
    ) => Effect.Effect<ReadonlyArray<EssentialReference>, LearningContentWriteError>
    readonly recordReferenceVerification: (
      revisionId: QuestionRevisionId,
      verification: ReferenceVerification,
    ) => Effect.Effect<void, LearningContentWriteError>
    readonly recordVerification: (
      revisionId: QuestionRevisionId,
      verification: {
        readonly verifierId: UserId
        readonly verifiedAt: DateTime.Utc
        readonly expertReasoning: Option.Option<string>
      },
    ) => Effect.Effect<void, LearningContentWriteError>
    readonly publishDraft: (publication: {
      readonly questionId: WrittenQuestionId
      readonly revisionId: QuestionRevisionId
      readonly changeKind: RecordedChangeKind
    }) => Effect.Effect<void, LearningContentWriteError>
    readonly discardDraft: (
      revisionId: QuestionRevisionId,
    ) => Effect.Effect<void, LearningContentWriteError>
    readonly removeUnpublishedQuestion: (
      questionId: WrittenQuestionId,
    ) => Effect.Effect<void, LearningContentWriteError>
    readonly assignPaths: (
      questionId: WrittenQuestionId,
      documentId: ReferenceDocumentId,
      pathIds: ReadonlyArray<QualificationPathId>,
    ) => Effect.Effect<void, LearningContentWriteError>
    readonly unassignPaths: (
      questionId: WrittenQuestionId,
      pathIds: ReadonlyArray<QualificationPathId>,
    ) => Effect.Effect<void, LearningContentWriteError>
    readonly recordPathChanges: (record: {
      readonly questionId: WrittenQuestionId
      readonly actorId: UserId
      readonly changedAt: DateTime.Utc
      readonly changes: ReadonlyArray<RecordedPathChange>
    }) => Effect.Effect<void, LearningContentWriteError>
  }
>()('api/modules/learning-content/WrittenDraftRepository') {}
