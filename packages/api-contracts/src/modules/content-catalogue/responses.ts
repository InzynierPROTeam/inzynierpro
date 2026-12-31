import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import {
  GuidelinesKind,
  GuidelinesVersionNumber,
} from '@inzpro/domain/modules/guidelines/guidelines'
import {
  DocumentEditionId,
  DocumentPageCount,
  DocumentPageNumber,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  VerificationReasoning,
  adminVerification,
  mcpVerification,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { QuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import {
  QuestionReferenceKind,
  QuestionReferencePosition,
} from '@inzpro/domain/modules/learning-content/question-reference'
import { RecordedChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  ExamReportBand,
  ExamReportCount,
} from '@inzpro/domain/modules/learning-content/regional-question-link'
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
import { DocumentSection } from '~api-contracts/modules/learning-content/responses.js'
import { OffsetPaginatedResponse } from '~api-contracts/utils/pagination.js'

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

export const ContentPathsResponse = OffsetPaginatedResponse(ContentPath)

export type ContentPathsResponse = typeof ContentPathsResponse.Type

export const ContentDocumentEdition = Schema.Struct({
  id: DocumentEditionId,
  label: Schema.NonEmptyString,
  // CONTRACT: False when the edition has no units to cite, so a reference names a PDF page instead.
  hasStructure: Schema.Boolean,
  pageCount: Schema.NullOr(DocumentPageCount),
})

export type ContentDocumentEdition = typeof ContentDocumentEdition.Type

export const ContentDocument = Schema.Struct({
  id: ReferenceDocumentId,
  abbreviation: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
  paths: Schema.Array(ContentPath),
  // CONTRACT: Null when the document has no published current edition.
  currentEdition: Schema.NullOr(ContentDocumentEdition),
})

export type ContentDocument = typeof ContentDocument.Type

export const UnitMatchesResponse = OffsetPaginatedResponse(
  Schema.Struct({
    address: DocumentSectionAddress,
    editionId: DocumentEditionId,
    snippet: Schema.optional(Schema.String),
    approximate: Schema.optional(Schema.Boolean),
  }),
)

export const ContentDocumentsResponse = OffsetPaginatedResponse(ContentDocument)

export type ContentDocumentsResponse = typeof ContentDocumentsResponse.Type

// CONTRACT: The cited unit first, then everything nested in it, in document order.
export const CatalogueDocumentFragment = Schema.Struct({
  edition: Schema.Struct({ id: DocumentEditionId, label: Schema.NonEmptyString }),
  sections: Schema.Array(DocumentSection),
})

export type CatalogueDocumentFragment = typeof CatalogueDocumentFragment.Type

export const QuestionPathAssignment = Schema.Struct({
  ...ContentPath.fields,
  assigned: Schema.Boolean,
})

export type QuestionPathAssignment = typeof QuestionPathAssignment.Type

export const revisionSummaryFields = {
  changeKind: Schema.NullOr(RecordedChangeKind),
  origin: QuestionOrigin,
  authorName: Schema.NullOr(Schema.String),
  createdAt: UtcIsoDateTime,
  publishedAt: Schema.NullOr(UtcIsoDateTime),
  withdrawnAt: Schema.NullOr(UtcIsoDateTime),
  isCurrent: Schema.Boolean,
}

export const RevisionReference = Schema.Struct({
  position: QuestionReferencePosition,
  document: Schema.Struct({
    id: ReferenceDocumentId,
    abbreviation: Schema.NonEmptyString,
    title: Schema.NonEmptyString,
  }),
  address: Schema.NullOr(DocumentSectionAddress),
  page: Schema.NullOr(DocumentPageNumber),
  kind: QuestionReferenceKind,
  isCritical: Schema.Boolean,
  // CONTRACT: Null when the document has no published current edition.
  currentEdition: Schema.NullOr(
    Schema.Struct({ id: DocumentEditionId, label: Schema.NonEmptyString }),
  ),
  verification: Schema.NullOr(
    Schema.Struct({
      editionId: DocumentEditionId,
      editionLabel: Schema.NonEmptyString,
      reasoning: Schema.NonEmptyString,
    }),
  ),
})

export type RevisionReference = typeof RevisionReference.Type

export const RevisionVerification = Schema.Struct({
  verifiedAt: UtcIsoDateTime,
  verifierName: Schema.NullOr(Schema.String),
  // CONTRACT: Set only for expert judgement; otherwise each essential reference carries its reasoning.
  expertReasoning: Schema.NullOr(Schema.NonEmptyString),
})

export type RevisionVerification = typeof RevisionVerification.Type

export const QuestionWorkItem = Schema.Struct({
  id: WorkItemId,
  kind: WorkKind,
  title: Schema.NullOr(Schema.String),
  status: WorkStatus,
  priority: WorkPriority,
  createdAt: UtcIsoDateTime,
})

export type QuestionWorkItem = typeof QuestionWorkItem.Type

export const QuestionWorkItemsResponse = OffsetPaginatedResponse(QuestionWorkItem)

export type QuestionWorkItemsResponse = typeof QuestionWorkItemsResponse.Type

export const ExamReportSummary = Schema.Struct({
  historical: ExamReportCount,
  confirmed: ExamReportCount,
  official: ExamReportCount,
  total: ExamReportCount,
  band: ExamReportBand,
})

export const ReviewGuidelines = Schema.Struct({
  kind: GuidelinesKind,
  version: GuidelinesVersionNumber,
})

export const DraftQuote = Schema.Struct({
  position: QuestionReferencePosition,
  editionId: DocumentEditionId,
  address: DocumentSectionAddress,
  quote: VerificationReasoning,
})

export const DraftReview = Schema.Struct({
  origin: Schema.Literals([adminVerification, mcpVerification]),
  clientId: Schema.NullOr(Schema.NonEmptyString),
  guidelinesVersions: Schema.Array(ReviewGuidelines),
  reasons: Schema.Array(VerificationReasoning),
  quotes: Schema.Array(DraftQuote),
  noChecksReason: Schema.NullOr(VerificationReasoning),
})

export type DraftReview = typeof DraftReview.Type
