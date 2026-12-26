import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { ExternalUrl } from '@inzpro/domain/common/external-url'
import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import {
  ContentAvailability,
  DocumentEditionId,
  EditionTextKind,
} from '@inzpro/domain/modules/learning-content/document-edition'
import {
  DocumentSectionAddress,
  enclosingUnitAddress,
  SectionPosition,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import { DocumentSectionStatus } from '@inzpro/domain/modules/learning-content/document-section-status'
import {
  ReferenceDocumentCode,
  ReferenceDocumentId,
  ReferenceDocumentKind,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Option, Schema } from 'effect'

export const ReferenceDocument = Schema.Struct({
  id: ReferenceDocumentId,
  kind: ReferenceDocumentKind,
  code: ReferenceDocumentCode,
  abbreviation: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
  description: Schema.OptionFromNullOr(Schema.NonEmptyString),
})

export type ReferenceDocument = typeof ReferenceDocument.Type

export const DocumentEdition = Schema.Struct({
  id: DocumentEditionId,
  documentId: ReferenceDocumentId,
  label: Schema.NonEmptyString,
  textKind: EditionTextKind,
  effectiveFrom: DateTimeUtc,
  externalUrl: ExternalUrl,
  pdfAssetId: Schema.OptionFromNullOr(ContentAssetId),
  availability: ContentAvailability,
  downloadable: Schema.Boolean,
  published: Schema.Boolean,
})

export type DocumentEdition = typeof DocumentEdition.Type

export const DocumentSectionContent = Schema.Struct({
  editionId: DocumentEditionId,
  address: DocumentSectionAddress,
  parentAddress: Schema.OptionFromNullOr(DocumentSectionAddress),
  position: SectionPosition,
  title: Schema.OptionFromNullOr(Schema.NonEmptyString),
  marker: Schema.OptionFromNullOr(Schema.NonEmptyString),
  status: DocumentSectionStatus,
  content: Schema.OptionFromNullOr(RichContent),
}).check(
  Schema.makeFilter(
    section =>
      Option.match(enclosingUnitAddress(section.address), {
        onNone: () => true,
        onSome: enclosing => Option.contains(section.parentAddress, enclosing),
      }),
    { message: 'A nested unit belongs to the unit its address extends.' },
  ),
)

export type DocumentSectionContent = typeof DocumentSectionContent.Type

export const SectionRelocation = Schema.Struct({
  editionId: DocumentEditionId,
  fromEditionId: Schema.OptionFromNullOr(DocumentEditionId),
  fromAddress: DocumentSectionAddress,
  toAddress: DocumentSectionAddress,
  reason: Schema.NonEmptyString,
})

export type SectionRelocation = typeof SectionRelocation.Type
