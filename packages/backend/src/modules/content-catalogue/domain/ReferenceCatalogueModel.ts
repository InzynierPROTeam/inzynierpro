import {
  DocumentEditionId,
  type DocumentPageCount,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { DocumentSectionStatus } from '@inzpro/domain/modules/learning-content/document-section-status'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { type Option, Schema } from 'effect'
import type { DocumentSection } from '~backend/modules/sources/public.js'

import { ContentPath } from './CatalogueModel.js'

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

export type DocumentFragmentSource = DocumentFragment & {
  readonly root: DocumentSection
}

export const fragmentSectionFields = {
  address: DocumentSectionAddress,
  parentAddress: Schema.OptionFromNullOr(DocumentSectionAddress),
  title: Schema.OptionFromNullOr(Schema.NonEmptyString),
  marker: Schema.OptionFromNullOr(Schema.NonEmptyString),
  status: DocumentSectionStatus,
  content: Schema.OptionFromNullOr(RichContent),
}

export const FoundFragment = Schema.Struct({
  snippet: Schema.optional(Schema.String),
  approximate: Schema.optional(Schema.Boolean),
  documentId: ReferenceDocumentId,
  documentAbbreviation: Schema.NonEmptyString,
  editionId: DocumentEditionId,
  address: DocumentSectionAddress,
  title: Schema.OptionFromNullOr(Schema.NonEmptyString),
  content: Schema.OptionFromNullOr(RichContent),
})

export type FoundFragment = typeof FoundFragment.Type
