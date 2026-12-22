import {
  DocumentEditionId,
  type DocumentPageCount,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { type Option } from 'effect'
import { type DocumentSection } from '~backend/modules/learning-content/domain/ReferenceDocumentModel.js'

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

export type DocumentFragmentSource = DocumentFragment & { readonly root: DocumentSection }
