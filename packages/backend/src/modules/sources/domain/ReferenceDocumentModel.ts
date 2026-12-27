import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { ExternalUrl } from '@inzpro/domain/common/external-url'
import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import {
  ContentAvailability,
  DocumentEditionId,
  EditionTextKind,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { DocumentSectionStatus } from '@inzpro/domain/modules/learning-content/document-section-status'
import {
  ReferenceDocumentCode,
  ReferenceDocumentId,
  ReferenceDocumentKind,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { KnowledgeDepth } from '@inzpro/domain/modules/learning-content/syllabus'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'

export const ReferenceDocumentSummary = Schema.Struct({
  id: ReferenceDocumentId,
  code: ReferenceDocumentCode,
  kind: ReferenceDocumentKind,
  abbreviation: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
  editionLabel: Schema.NonEmptyString,
  depth: Schema.OptionFromNullOr(KnowledgeDepth),
  partialScope: Schema.OptionFromNullOr(Schema.NonEmptyString),
})

export type ReferenceDocumentSummary = typeof ReferenceDocumentSummary.Type

export const PublishedEdition = Schema.Struct({
  id: DocumentEditionId,
  label: Schema.NonEmptyString,
  textKind: EditionTextKind,
  effectiveFrom: DateTimeUtc,
  externalUrl: ExternalUrl,
  availability: ContentAvailability,
  downloadable: Schema.Boolean,
  pdfAssetId: Schema.OptionFromNullOr(ContentAssetId),
})

export type PublishedEdition = typeof PublishedEdition.Type

export const PublishedReferenceDocument = Schema.Struct({
  id: ReferenceDocumentId,
  code: ReferenceDocumentCode,
  kind: ReferenceDocumentKind,
  abbreviation: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
  description: Schema.OptionFromNullOr(Schema.NonEmptyString),
  depth: Schema.OptionFromNullOr(KnowledgeDepth),
  partialScope: Schema.OptionFromNullOr(Schema.NonEmptyString),
  coveredUnits: Schema.Array(DocumentSectionAddress),
  edition: PublishedEdition,
})

export type PublishedReferenceDocument = typeof PublishedReferenceDocument.Type

export const DocumentSection = Schema.Struct({
  address: DocumentSectionAddress,
  parentAddress: Schema.OptionFromNullOr(DocumentSectionAddress),
  title: Schema.OptionFromNullOr(Schema.NonEmptyString),
  marker: Schema.OptionFromNullOr(Schema.NonEmptyString),
  status: DocumentSectionStatus,
  content: Schema.OptionFromNullOr(RichContent),
})

export type DocumentSection = typeof DocumentSection.Type
