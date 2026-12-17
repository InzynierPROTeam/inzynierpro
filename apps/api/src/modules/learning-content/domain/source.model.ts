import type { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type {
  ReferenceDocumentKind,
  ReferenceDocumentId,
  ReferenceDocumentCode,
} from '@inzpro/domain/modules/learning-content/reference-document'
import type { DateTime } from 'effect'
import type { Option } from 'effect'

import type { SectionRelocation } from './learning-content.model.js'
import type { DocumentEdition } from './learning-content.model.js'

export type DocumentDetails = {
  readonly kind: ReferenceDocumentKind
  readonly code: ReferenceDocumentCode
  readonly abbreviation: string
  readonly title: string
  readonly description: Option.Option<string>
  readonly eliIdentifier: Option.Option<string>
}

export type SourceDocument = DocumentDetails & {
  readonly id: ReferenceDocumentId
  readonly currentEditionId: Option.Option<DocumentEditionId>
}

export type EditionOfficialFile = {
  readonly assetId: ContentAssetId
  readonly title: string
  readonly position: number
  readonly sourceUrl: string
}

export type EditionDetails = Omit<DocumentEdition, 'published' | 'id' | 'documentId'> & {
  readonly baseText: Option.Option<string>
  readonly amendingProvisions: ReadonlyArray<string>
  readonly stateDate: Option.Option<DateTime.Utc>
}

export type SourceEdition = EditionDetails & {
  readonly id: DocumentEditionId
  readonly documentId: ReferenceDocumentId
  readonly publishedAt: Option.Option<DateTime.Utc>
}

export type EditionSharing = Pick<EditionDetails, 'availability' | 'downloadable'>

export type EditionRelocation = Omit<SectionRelocation, 'editionId' | 'fromEditionId'>
