import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import {
  DocumentEditionId,
  DocumentPageNumber,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { QuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import {
  QuestionReferenceKind,
  QuestionReferencePosition,
} from '@inzpro/domain/modules/learning-content/question-reference'
import { RecordedChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationKindCode } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { QualificationScopeCode } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { SpecializationCode } from '@inzpro/domain/modules/qualification-paths/specialization'
import {
  WorkItemId,
  WorkKind,
  WorkPriority,
  WorkStatus,
} from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { DraftReview } from '~backend/modules/learning-content/public.js'

export const ContentPath = Schema.Struct({
  id: QualificationPathId,
  name: Schema.NonEmptyString,
  specialization: Schema.Struct({
    code: SpecializationCode,
    name: Schema.NonEmptyString,
    description: Schema.NullOr(Schema.NonEmptyString),
  }),
  kind: Schema.Struct({
    code: QualificationKindCode,
    name: Schema.NonEmptyString,
  }),
  scope: Schema.Struct({
    code: QualificationScopeCode,
    name: Schema.NonEmptyString,
  }),
})

export type ContentPath = typeof ContentPath.Type

export const QuestionPathAssignment = Schema.Struct({
  ...ContentPath.fields,
  assigned: Schema.Boolean,
})

export type QuestionPathAssignment = typeof QuestionPathAssignment.Type

export const revisionSummaryFields = {
  changeKind: Schema.OptionFromNullOr(RecordedChangeKind),
  origin: QuestionOrigin,
  authorName: Schema.OptionFromNullOr(Schema.String),
  createdAt: DateTimeUtc,
  publishedAt: Schema.OptionFromNullOr(DateTimeUtc),
  withdrawnAt: Schema.OptionFromNullOr(DateTimeUtc),
  isCurrent: Schema.Boolean,
}

export const revisionVerificationFields = {
  withdrawalReason: Schema.OptionFromNullOr(Schema.String),
  review: Schema.optionalKey(Schema.NullOr(DraftReview)),
  blocker: Schema.optionalKey(Schema.NullOr(Schema.String)),
  verifiedAt: Schema.OptionFromNullOr(DateTimeUtc),
  verifierName: Schema.OptionFromNullOr(Schema.String),
  expertReasoning: Schema.OptionFromNullOr(Schema.NonEmptyString),
}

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

export const LinkedWorkItem = Schema.Struct({
  id: WorkItemId,
  kind: WorkKind,
  title: Schema.OptionFromNullOr(Schema.String),
  status: WorkStatus,
  priority: WorkPriority,
  createdAt: DateTimeUtc,
})

export type LinkedWorkItem = typeof LinkedWorkItem.Type
