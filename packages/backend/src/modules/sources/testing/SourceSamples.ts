import { ExternalUrl } from '@inzpro/domain/common/external-url'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { EliBuildId, EliWarningIndex } from '@inzpro/domain/modules/learning-content/eli-build'
import {
  ReferenceDocumentCode,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Option, Schema } from 'effect'
import { PdfAsset } from '~backend/runtime/storage/StoredFileModel.js'

import type { RecordedWarning } from '../domain/editions/BuildWarningRules.js'
import {
  DocumentSection,
  type PublishedReferenceDocument,
} from '../domain/ReferenceDocumentModel.js'
import type { SourceDocument, SourceEdition } from '../domain/SourceModel.js'

export const documentId = ReferenceDocumentId.make('0198a000-0000-7000-8000-000000000010')

export const otherDocumentId = ReferenceDocumentId.make('0198a000-0000-7000-8000-000000000011')

export const editionId = DocumentEditionId.make('0198a000-0000-7000-8000-000000000020')

export const otherEditionId = DocumentEditionId.make('0198a000-0000-7000-8000-000000000021')

export const buildId = EliBuildId.make('0198a000-0000-7000-8000-000000000030')

export const day = (date: string) => DateTime.makeUnsafe(`${date}T00:00:00Z`)

export const address = (value: string) => DocumentSectionAddress.make(value)

export const sourceDocument = (fields: Partial<SourceDocument> = {}): SourceDocument => ({
  id: documentId,
  kind: 'statute',
  code: ReferenceDocumentCode.make('building-law'),
  abbreviation: 'PB',
  title: 'Building law',
  description: Option.none(),
  eliIdentifier: Option.none(),
  currentEditionId: Option.none(),
  ...fields,
})

export const sourceEdition = (fields: Partial<SourceEdition> = {}): SourceEdition => ({
  id: editionId,
  documentId,
  label: '2025',
  textKind: 'official_consolidated',
  effectiveFrom: day('2025-01-01'),
  externalUrl: 'https://example.org/act',
  pdfAssetId: Option.none(),
  availability: 'metadata_only',
  downloadable: false,
  baseText: Option.none(),
  amendingProvisions: [],
  stateDate: Option.none(),
  publishedAt: Option.none(),
  ...fields,
})

export const section = (
  value: string,
  fields: { readonly parent?: string; readonly title?: string } = {},
) =>
  Schema.decodeSync(DocumentSection)({
    address: value,
    parentAddress: fields.parent ?? null,
    title: fields.title ?? null,
    marker: null,
    status: 'in_force',
    content: null,
  })

export const warning = (index: number, fields: Partial<RecordedWarning> = {}): RecordedWarning => ({
  buildId,
  index: EliWarningIndex.make(index),
  kind: 'amendment_unresolved',
  instruction: `change ${index}`,
  address: Option.some(address('art:1')),
  resolutionAddress: Option.none(),
  handled: false,
  ...fields,
})

export const pathId = QualificationPathId.make('0198a000-0000-7000-8000-000000000040')

export const learner = UserId.make('0198a000-0000-7000-8000-000000000041')

export const pdfAssetId = ContentAssetId.make('0198a000-0000-7000-8000-000000000050')

export const otherPdfAssetId = ContentAssetId.make('0198a000-0000-7000-8000-000000000051')

export const publishedDocument = (
  fields: Partial<PublishedReferenceDocument['edition']> = {},
): PublishedReferenceDocument => ({
  id: documentId,
  code: ReferenceDocumentCode.make('building-law'),
  kind: 'statute',
  abbreviation: 'PB',
  title: 'Building law',
  description: Option.none(),
  depth: Option.none(),
  partialScope: Option.none(),
  coveredUnits: [],
  edition: {
    id: editionId,
    label: '2025',
    textKind: 'official_consolidated',
    effectiveFrom: day('2025-01-01'),
    externalUrl: ExternalUrl.make('https://example.org/act'),
    availability: 'full_content',
    downloadable: true,
    pdfAssetId: Option.some(pdfAssetId),
    ...fields,
  },
})

export const pdfAsset = Schema.decodeSync(PdfAsset)({
  id: pdfAssetId,
  storageKey: 'pdf/act',
  mediaType: 'application/pdf',
  size: 10,
  pageCount: 3,
})
