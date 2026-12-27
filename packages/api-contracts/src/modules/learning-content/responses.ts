import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { ExternalUrl } from '@inzpro/domain/common/external-url'
import {
  ByteSize,
  ContentAssetId,
  ImageDimension,
  ImageMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import {
  ContentAvailability,
  DocumentEditionId,
  DocumentPageCount,
  DocumentPageNumber,
  EditionTextKind,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { PackageAvailability } from '@inzpro/domain/modules/learning-content/document-package'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { DocumentSectionStatus } from '@inzpro/domain/modules/learning-content/document-section-status'
import { EliWarningIndex } from '@inzpro/domain/modules/learning-content/eli-build'
import {
  EliArticleCount,
  EliUnitCount,
  EliBuildId,
  EliArticleDesignation,
  EliBuildWarningKind,
  EliAmendmentWarningReason,
  eliBuildFailed,
  eliBuildQueued,
  eliBuildSucceeded,
} from '@inzpro/domain/modules/learning-content/eli-build'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  QuestionReferenceKind,
  excerptOmission,
  excerptUnit,
} from '@inzpro/domain/modules/learning-content/question-reference'
import {
  QuestionCount,
  ReferenceDocumentCode,
  ReferenceDocumentId,
  ReferenceDocumentKind,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { KnowledgeDepth } from '@inzpro/domain/modules/learning-content/syllabus'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { AnyRichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { OffsetPaginatedResponse } from '~api-contracts/utils/pagination.js'
import { CursorPaginatedResponse } from '~api-contracts/utils/pagination.js'

import { EditionPayload, SourceDocumentPayload } from './requests.js'

export const ContentAssetAddress = Schema.Struct({
  id: ContentAssetId,
  url: Schema.NullOr(Schema.String),
})

export type ContentAssetAddress = typeof ContentAssetAddress.Type

export const ResolvedRichContent = Schema.Struct({
  content: AnyRichContent,
  assets: Schema.Array(ContentAssetAddress),
})

export type ResolvedRichContent = typeof ResolvedRichContent.Type

export const ReferenceDocumentSummary = Schema.Struct({
  id: ReferenceDocumentId,
  code: ReferenceDocumentCode,
  kind: ReferenceDocumentKind,
  abbreviation: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
  editionLabel: Schema.NonEmptyString,
  depth: Schema.NullOr(KnowledgeDepth),
  partialScope: Schema.NullOr(Schema.NonEmptyString),
})

export type ReferenceDocumentSummary = typeof ReferenceDocumentSummary.Type

const ListStatus = Schema.NullOr(
  Schema.Struct({ listLabel: Schema.NonEmptyString, isCurrent: Schema.Boolean }),
)

export const PathScopeResponse = Schema.Struct({ acts: ListStatus, standards: ListStatus })

export type PathScopeResponse = typeof PathScopeResponse.Type

export const ReferenceDocumentsResponse = CursorPaginatedResponse(ReferenceDocumentSummary)

export const DocumentEdition = Schema.Struct({
  id: DocumentEditionId,
  label: Schema.NonEmptyString,
  textKind: EditionTextKind,
  effectiveFrom: UtcIsoDateTime,
  externalUrl: ExternalUrl,
  availability: ContentAvailability,
  downloadable: Schema.Boolean,
})

export type DocumentEdition = typeof DocumentEdition.Type

export const ReferenceDocument = Schema.Struct({
  files: Schema.optionalKey(
    Schema.NonEmptyArray(
      Schema.Struct({
        assetId: ContentAssetId,
        title: Schema.NonEmptyString,
        pageCount: DocumentPageCount,
        sourceUrl: ExternalUrl,
      }),
    ),
  ),
  id: ReferenceDocumentId,
  code: ReferenceDocumentCode,
  kind: ReferenceDocumentKind,
  abbreviation: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
  description: Schema.NullOr(Schema.NonEmptyString),
  depth: Schema.NullOr(KnowledgeDepth),
  partialScope: Schema.NullOr(Schema.NonEmptyString),
  coveredUnits: Schema.Array(DocumentSectionAddress),
  edition: DocumentEdition,
})

export type ReferenceDocument = typeof ReferenceDocument.Type

export const ReferenceDocumentResponse = Schema.Struct({ document: ReferenceDocument })

export const DocumentSection = Schema.Struct({
  address: DocumentSectionAddress,
  parentAddress: Schema.NullOr(DocumentSectionAddress),
  title: Schema.NullOr(Schema.NonEmptyString),
  // CONTRACT: Null when no marker is stored; clients then derive the label from the address.
  marker: Schema.NullOr(Schema.NonEmptyString),
  status: DocumentSectionStatus,
  content: Schema.NullOr(ResolvedRichContent),
})

export type DocumentSection = typeof DocumentSection.Type

export const DocumentSectionsResponse = Schema.Struct({ sections: Schema.Array(DocumentSection) })

export const DocumentPdfResponse = Schema.Struct({ url: Schema.String })

export const DocumentPdfDownloadResponse = Schema.Struct({
  url: Schema.String,
  files: Schema.optionalKey(
    Schema.NonEmptyArray(
      Schema.Struct({
        assetId: ContentAssetId,
        title: Schema.NonEmptyString,
        sourceUrl: ExternalUrl,
        url: Schema.String,
      }),
    ),
  ),
})

export type DocumentPdfResponse = typeof DocumentPdfResponse.Type

export const DocumentPackageCandidate = Schema.Struct({
  id: ReferenceDocumentId,
  code: ReferenceDocumentCode,
  kind: ReferenceDocumentKind,
  abbreviation: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
  editionLabel: Schema.NonEmptyString,
  textKind: EditionTextKind,
  availability: PackageAvailability,
  // CONTRACT: Null when the current edition has no PDF.
  pdf: Schema.NullOr(Schema.Struct({ pageCount: DocumentPageCount, size: ByteSize })),
})

export type DocumentPackageCandidate = typeof DocumentPackageCandidate.Type

// CONTRACT: All path documents with a published current edition, unpaginated, in path order.
export const DocumentPackageCandidatesResponse = Schema.Struct({
  documents: Schema.Array(DocumentPackageCandidate),
})

export const ReferenceExcerptItem = Schema.Union([
  Schema.Struct({ kind: Schema.Literal(excerptUnit), section: DocumentSection }),
  // CONTRACT: Stands for one or more consecutive units of `parentAddress` left out of the excerpt, in their place among its units.
  Schema.Struct({ kind: Schema.Literal(excerptOmission), parentAddress: DocumentSectionAddress }),
])

export type ReferenceExcerptItem = typeof ReferenceExcerptItem.Type

export const ReferenceExcerpt = Schema.Struct({
  // CONTRACT: Document order; the first item is a unit that every other item descends from, and nesting follows each item's parent address.
  items: Schema.Array(ReferenceExcerptItem),
  includesSiblings: Schema.Boolean,
})

export type ReferenceExcerpt = typeof ReferenceExcerpt.Type

export const QuestionReference = Schema.Struct({
  document: Schema.Struct({
    code: ReferenceDocumentCode,
    abbreviation: Schema.NonEmptyString,
    title: Schema.NonEmptyString,
  }),
  // CONTRACT: Null address and page refer to the whole document.
  address: Schema.NullOr(DocumentSectionAddress),
  page: Schema.NullOr(DocumentPageNumber),
  kind: QuestionReferenceKind,
  isCritical: Schema.Boolean,
  // CONTRACT: False when the document is not on the path, has no published applicable edition, an address is absent from that edition's full content, or a page cites an edition that is not PDF-only.
  isLinked: Schema.Boolean,
  historicalEditionId: Schema.optionalKey(DocumentEditionId),
  // CONTRACT: Null unless the reference is a linked direct basis citing a unit.
  excerpt: Schema.NullOr(ReferenceExcerpt),
})

export type QuestionReference = typeof QuestionReference.Type

export const DocumentUnitQuestionCount = Schema.Struct({
  address: DocumentSectionAddress,
  writtenQuestionCount: QuestionCount,
  oralQuestionCount: QuestionCount,
})

export type DocumentUnitQuestionCount = typeof DocumentUnitQuestionCount.Type

// CONTRACT: Lists only units with at least one linked question on the path; a part outside the learner's exam access scope counts zero, and a count includes questions linked to the unit's nested units.
export const DocumentQuestionCountsResponse = Schema.Struct({
  units: Schema.Array(DocumentUnitQuestionCount),
})

export const LinkedWrittenQuestion = Schema.Struct({
  questionId: WrittenQuestionId,
  body: Schema.NonEmptyString,
})

export type LinkedWrittenQuestion = typeof LinkedWrittenQuestion.Type

export const LinkedWrittenQuestionsResponse = CursorPaginatedResponse(LinkedWrittenQuestion)

export const LinkedOralQuestion = Schema.Struct({
  questionId: OralQuestionId,
  body: ResolvedRichContent,
})

export type LinkedOralQuestion = typeof LinkedOralQuestion.Type

export const LinkedOralQuestionsResponse = CursorPaginatedResponse(LinkedOralQuestion)

export const ContentUpload = Schema.Struct({
  assetId: ContentAssetId,
  uploadUrl: Schema.NonEmptyString,
  expiresAt: UtcIsoDateTime,
})

export type ContentUpload = typeof ContentUpload.Type

export const UploadedImage = Schema.Struct({
  id: ContentAssetId,
  mediaType: ImageMediaType,
  width: ImageDimension,
  height: ImageDimension,
  size: ByteSize,
  url: Schema.NonEmptyString,
})

export type UploadedImage = typeof UploadedImage.Type

export const DiscardedDraft = Schema.Struct({ questionRemoved: Schema.Boolean })

export type DiscardedDraft = typeof DiscardedDraft.Type

export const PublishDraftResponse = Schema.Struct({ workItemId: Schema.NullOr(WorkItemId) })

export const SourceDocument = Schema.Struct({
  id: ReferenceDocumentId,
  ...SourceDocumentPayload.fields,
  currentEditionId: Schema.NullOr(DocumentEditionId),
})

export const SourceDocuments = OffsetPaginatedResponse(SourceDocument)
export const SavedDocument = Schema.Struct({ id: ReferenceDocumentId })

export const SavedEdition = Schema.Struct({ id: DocumentEditionId })

export const EditionSummary = Schema.Struct({
  ...SavedEdition.fields,
  documentId: ReferenceDocumentId,
  label: Schema.NonEmptyString,
  publishedAt: Schema.NullOr(UtcIsoDateTime),
  availability: ContentAvailability,
})

export const SourceEditions = OffsetPaginatedResponse(EditionSummary)

export const SourceEdition = Schema.Struct({
  ...EditionSummary.fields,
  ...EditionPayload.fields,
  reviewBuildId: Schema.NullOr(EliBuildId),
  pdf: Schema.NullOr(Schema.Struct({ url: Schema.String, pageCount: DocumentPageCount })),
})

export const UploadedPdf = Schema.Struct({ id: ContentAssetId, pageCount: DocumentPageCount })

export const StartedEliBuild = Schema.Struct({ id: EliBuildId })

export const EliAmendmentChange = Schema.Struct({
  identifier: EliIdentifier,
  article: EliArticleDesignation,
  point: Schema.String,
  instruction: Schema.optionalKey(Schema.String),
  address: DocumentSectionAddress,
})

const warningFields = {
  kind: EliBuildWarningKind,
  instruction: Schema.optionalKey(Schema.String),
  reason: Schema.optionalKey(EliAmendmentWarningReason),
  address: Schema.NullOr(DocumentSectionAddress),
}

const EliBuildReport = Schema.Struct({
  unitCount: EliUnitCount,
  pdfArticleCount: Schema.NullOr(EliArticleCount),
  changes: Schema.optionalKey(Schema.Array(EliAmendmentChange)),
  warnings: Schema.Array(Schema.Struct(warningFields)),
  comparison: Schema.NullOr(
    Schema.Struct({
      previousEditionId: DocumentEditionId,
      added: Schema.Array(DocumentSectionAddress),
      changed: Schema.Array(DocumentSectionAddress),
      removed: Schema.Array(DocumentSectionAddress),
    }),
  ),
})

const eliBuildFields = { id: EliBuildId, identifier: EliIdentifier }

export const EliBuild = Schema.Union([
  Schema.Struct({ ...eliBuildFields, status: Schema.Literal(eliBuildQueued) }),
  Schema.Struct({ ...eliBuildFields, status: Schema.Literal(eliBuildFailed) }),
  Schema.Struct({
    ...eliBuildFields,
    status: Schema.Literal(eliBuildSucceeded),
    editionId: DocumentEditionId,
    report: EliBuildReport,
  }),
])

export type EliBuild = typeof EliBuild.Type

export const EditionRelocation = Schema.Struct({
  fromAddress: DocumentSectionAddress,
  toAddress: DocumentSectionAddress,
  reason: Schema.String,
})

export const EditionRelocations = OffsetPaginatedResponse(EditionRelocation)

export const EditionTree = Schema.Struct({
  sections: Schema.Array(DocumentSection),
  previousEditionId: Schema.NullOr(DocumentEditionId),
  warnings: Schema.Array(
    Schema.Struct({
      buildId: EliBuildId,
      index: EliWarningIndex,
      ...warningFields,
    }),
  ),
  relocations: Schema.Array(EditionRelocation),
})
