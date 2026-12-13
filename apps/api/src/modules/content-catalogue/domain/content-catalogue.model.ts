import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import {
  DocumentEditionId,
  type DocumentPageCount,
  DocumentPageNumber,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import {
  LearnerAnswerCount,
  QuestionPathCount,
  QuestionDraftState,
  QuestionDraftVersion,
  QuestionOrigin,
  QuestionPathChange,
  QuestionPathChangeId,
  QuestionState,
} from '@inzpro/domain/modules/learning-content/question-draft'
import {
  QuestionReferenceKind,
  QuestionReferencePosition,
} from '@inzpro/domain/modules/learning-content/question-reference'
import { RecordedChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationKindCode } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { QualificationScopeCode } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { SpecializationCode } from '@inzpro/domain/modules/qualification-paths/specialization'
import {
  WorkItemCount,
  WorkItemId,
  WorkKind,
  WorkPriority,
  WorkStatus,
} from '@inzpro/domain/modules/work-items/work-item'
import { AnyRichContent } from '@inzpro/rich-content/rich-content'
import { type Option, Schema } from 'effect'
import type { DocumentSection } from '~api/modules/learning-content/domain/reference-document.model.js'

export const QuestionSummary = Schema.Struct({
  questionId: WrittenQuestionId,
  documentAbbreviation: Schema.NonEmptyString,
  body: Schema.NonEmptyString,
  state: QuestionState,
  draftState: QuestionDraftState,
  pathCount: QuestionPathCount,
  openWorkItemCount: WorkItemCount,
  updatedAt: DateTimeUtc,
})

export type QuestionSummary = typeof QuestionSummary.Type

export const ContentPath = Schema.Struct({
  id: QualificationPathId,
  name: Schema.NonEmptyString,
  specialization: Schema.Struct({
    code: SpecializationCode,
    name: Schema.NonEmptyString,
    description: Schema.NullOr(Schema.NonEmptyString),
  }),
  kind: Schema.Struct({ code: QualificationKindCode, name: Schema.NonEmptyString }),
  scope: Schema.Struct({ code: QualificationScopeCode, name: Schema.NonEmptyString }),
})

export type ContentPath = typeof ContentPath.Type

export type ContentDocumentEdition = {
  readonly id: DocumentEditionId
  readonly label: string
  readonly hasStructure: boolean
  readonly pageCount: Option.Option<DocumentPageCount>
}

export type ContentDocument = {
  readonly id: ReferenceDocumentId
  readonly abbreviation: string
  readonly title: string
  readonly paths: ReadonlyArray<ContentPath>
  readonly currentEdition: Option.Option<ContentDocumentEdition>
}

export type DocumentFragment = {
  readonly edition: { readonly id: DocumentEditionId; readonly label: string }
  readonly sections: ReadonlyArray<DocumentSection>
}

export const QuestionPathAssignment = Schema.Struct({
  ...ContentPath.fields,
  assigned: Schema.Boolean,
})

export type QuestionPathAssignment = typeof QuestionPathAssignment.Type

export const QuestionHead = Schema.Struct({
  documentId: ReferenceDocumentId,
  documentAbbreviation: Schema.NonEmptyString,
  documentTitle: Schema.NonEmptyString,
  state: QuestionState,
  publishedRevisionId: Schema.OptionFromNullOr(QuestionRevisionId),
  draftRevisionId: Schema.OptionFromNullOr(QuestionRevisionId),
  draftVersion: Schema.OptionFromNullOr(QuestionDraftVersion),
})

export type QuestionHead = typeof QuestionHead.Type

export type QuestionDetails = QuestionHead & {
  readonly questionId: WrittenQuestionId
  readonly paths: ReadonlyArray<QuestionPathAssignment>
}

export const RevisionSummary = Schema.Struct({
  revisionId: QuestionRevisionId,
  changeKind: Schema.OptionFromNullOr(RecordedChangeKind),
  origin: QuestionOrigin,
  authorName: Schema.OptionFromNullOr(Schema.String),
  createdAt: DateTimeUtc,
  publishedAt: Schema.OptionFromNullOr(DateTimeUtc),
  withdrawnAt: Schema.OptionFromNullOr(DateTimeUtc),
  isCurrent: Schema.Boolean,
})

export type RevisionSummary = typeof RevisionSummary.Type

export const RevisionAnswer = Schema.Struct({
  id: QuestionAnswerId,
  text: Schema.NonEmptyString,
  isCorrect: Schema.Boolean,
  selectionCount: LearnerAnswerCount,
})

export type RevisionAnswer = typeof RevisionAnswer.Type

export const RevisionReference = Schema.Struct({
  position: QuestionReferencePosition,
  documentId: ReferenceDocumentId,
  documentAbbreviation: Schema.NonEmptyString,
  documentTitle: Schema.NonEmptyString,
  address: Schema.OptionFromNullOr(DocumentSectionAddress),
  page: Schema.OptionFromNullOr(DocumentPageNumber),
  kind: QuestionReferenceKind,
  isCritical: Schema.Boolean,
  currentEditionId: Schema.OptionFromNullOr(DocumentEditionId),
  currentEditionLabel: Schema.OptionFromNullOr(Schema.NonEmptyString),
  verifiedEditionId: Schema.OptionFromNullOr(DocumentEditionId),
  verifiedEditionLabel: Schema.OptionFromNullOr(Schema.NonEmptyString),
  verificationReasoning: Schema.OptionFromNullOr(Schema.NonEmptyString),
})

export type RevisionReference = typeof RevisionReference.Type

export const RevisionHead = Schema.Struct({
  ...RevisionSummary.fields,
  version: QuestionDraftVersion,
  body: Schema.NonEmptyString,
  explanation: AnyRichContent,
  withdrawalReason: Schema.OptionFromNullOr(Schema.String),
  verifiedAt: Schema.OptionFromNullOr(DateTimeUtc),
  verifierName: Schema.OptionFromNullOr(Schema.String),
  expertReasoning: Schema.OptionFromNullOr(Schema.NonEmptyString),
  answerCount: LearnerAnswerCount,
  correctCount: LearnerAnswerCount,
})

export type RevisionHead = typeof RevisionHead.Type

export type Revision = RevisionHead & {
  readonly answers: ReadonlyArray<RevisionAnswer>
  readonly references: ReadonlyArray<RevisionReference>
}

export const PathChangeEntry = Schema.Struct({
  id: QuestionPathChangeId,
  pathName: Schema.NonEmptyString,
  change: QuestionPathChange,
  actorName: Schema.OptionFromNullOr(Schema.String),
  changedAt: DateTimeUtc,
})

export type PathChangeEntry = typeof PathChangeEntry.Type

export const LinkedWorkItem = Schema.Struct({
  id: WorkItemId,
  kind: WorkKind,
  title: Schema.OptionFromNullOr(Schema.String),
  status: WorkStatus,
  priority: WorkPriority,
  createdAt: DateTimeUtc,
})

export type LinkedWorkItem = typeof LinkedWorkItem.Type
