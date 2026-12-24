import type { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import type {
  ContentAvailability,
  EditionTextKind,
} from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type {
  ReferenceDocumentKind,
  ReferenceDocumentId,
  ReferenceDocumentCode,
} from '@inzpro/domain/modules/learning-content/reference-document'
import type { DateTime } from 'effect'
import type { Option } from 'effect'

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

export type EditionDetails = {
  readonly label: string
  readonly textKind: EditionTextKind
  readonly effectiveFrom: DateTime.Utc
  readonly externalUrl: string
  readonly pdfAssetId: Option.Option<ContentAssetId>
  readonly availability: ContentAvailability
  readonly downloadable: boolean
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

export type EditionRelocation = {
  readonly fromAddress: DocumentSectionAddress
  readonly toAddress: DocumentSectionAddress
  readonly reason: string
}

export type RecordedEdition = {
  readonly id: DocumentEditionId
  readonly relocations: ReadonlyArray<
    EditionRelocation & { readonly fromEditionId: Option.Option<DocumentEditionId> }
  >
}

export type EditionPosition = {
  readonly id: DocumentEditionId
  readonly effectiveFrom: DateTime.Utc
}
