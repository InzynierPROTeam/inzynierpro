import { ExternalUrl } from '@inzpro/domain/common/external-url'
import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import {
  ReferenceDocumentCode,
  type ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Layer, Option, Schema } from 'effect'
import * as SqlStoredFiles from '~backend/runtime/storage/SqlStoredFiles.js'
import { PdfAsset } from '~backend/runtime/storage/StoredFileModel.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'

import { EditionRepository } from '../application/ports/EditionRepository.js'
import { ReferenceDocumentRepository } from '../application/ports/ReferenceDocumentRepository.js'
import { positionSections } from '../domain/DocumentSectionRules.js'
import type { DocumentSection } from '../domain/ReferenceDocumentModel.js'
import type { DocumentDetails, EditionDetails } from '../domain/SourceModel.js'
import * as Sources from '../layers.js'
import { day, section } from './SourceSamples.js'

export const database = onTestDatabase(Layer.mergeAll(Sources.adapters, SqlStoredFiles.layer))

export const storedDocument = Effect.fn('Sources.SourceWorld.storedDocument')(function* (
  code: string,
  fields: Partial<DocumentDetails> = {},
) {
  const referenceDocumentRepository = yield* ReferenceDocumentRepository

  const { id } = yield* referenceDocumentRepository.create({
    kind: 'statute',
    code: ReferenceDocumentCode.make(code),
    abbreviation: code,
    title: `Title of ${code}`,
    description: Option.none(),
    eliIdentifier: Option.none(),
    ...fields,
  })

  return id
})

export const editionDetails = (fields: Partial<EditionDetails> = {}): EditionDetails => ({
  label: '2025',
  textKind: 'official_consolidated',
  effectiveFrom: day('2025-01-01'),
  externalUrl: ExternalUrl.make('https://example.org/act'),
  pdfAssetId: Option.none(),
  availability: 'metadata_only',
  downloadable: false,
  baseText: Option.none(),
  amendingProvisions: [],
  stateDate: Option.none(),
  ...fields,
})

export const storedEdition = Effect.fn('Sources.SourceWorld.storedEdition')(function* (
  documentId: ReferenceDocumentId,
  fields: Partial<EditionDetails> = {},
) {
  const editionRepository = yield* EditionRepository
  const { id } = yield* editionRepository.create({ ...editionDetails(fields), documentId })

  return id
})

export const storedSections = Effect.fn('Sources.SourceWorld.storedSections')(function* (
  editionId: DocumentEditionId,
  sections: ReadonlyArray<DocumentSection> = [section('art:1')],
) {
  const editionRepository = yield* EditionRepository

  yield* editionRepository.replaceSections(editionId, positionSections(sections))
})

export const storedPdf = Effect.fn('Sources.SourceWorld.storedPdf')(function* (last: number) {
  const id = ContentAssetId.make(
    `0198a000-0000-7000-8000-0000000009${String(last).padStart(2, '0')}`,
  )

  const storedFiles = yield* StoredFiles

  yield* storedFiles.add(
    yield* Schema.decodeEffect(PdfAsset)({
      id,
      storageKey: `probe/sources/${last}`,
      mediaType: 'application/pdf',
      size: 10,
      pageCount: last,
    }),
  )

  return id
})
