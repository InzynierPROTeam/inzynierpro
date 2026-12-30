import { expect } from '@effect/vitest'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import { CatalogueDocumentMaterialNotFound } from '@inzpro/api-contracts/modules/content-catalogue/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Option, Schema } from 'effect'
import { FetchHttpClient, HttpClient } from 'effect/http'
import * as SourceWorld from '~backend/modules/sources/testing/SourceWorld.js'
import { FileStorage } from '~backend/runtime/storage/FileStorage.js'
import * as S3FileStorage from '~backend/runtime/storage/S3FileStorage.js'
import { PdfAsset } from '~backend/runtime/storage/StoredFileModel.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { examConfiguration, pathOf } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'
import { TestBucket } from '~backend/testing/TestBucket.js'

import * as Catalogue from '../testing/CataloguePorts.js'
import * as Visitors from '../testing/CatalogueVisitors.js'
import * as World from '../testing/CatalogueWorld.js'

const pdfBytes = new TextEncoder().encode('%PDF-1.4\n%test-only document\n')

const statute = Effect.gen(function* () {
  const documentId = yield* SourceWorld.storedDocument(`catalogue-${yield* World.newUuid}`)

  const editionId = yield* SourceWorld.storedEdition(documentId, {
    availability: 'full_content',
    label: 'Current',
  })

  yield* SourceWorld.storedSections(editionId, [
    Catalogue.sectionAt('art:5'),
    Catalogue.sectionAt('art:5/ust:1', 'art:5'),
    Catalogue.sectionAt('art:5/ust:1/txt:1', 'art:5/ust:1'),
    Catalogue.sectionAt('art:5/ust:2', 'art:5'),
    Catalogue.sectionAt('art:6'),
    Catalogue.sectionAt('art:10'),
  ])
  yield* SourceFixtures.publishEdition(editionId)
  yield* SourceFixtures.makeCurrentEdition(documentId, editionId)

  return { documentId, editionId }
})

const storeInServerBucket = Effect.fnUntraced(function* (key: string) {
  const { config } = yield* TestBucket

  yield* FileStorage.use(fileStorage =>
    fileStorage.put({ key, mediaType: 'application/pdf', body: pdfBytes }),
  ).pipe(Effect.provide(S3FileStorage.configured(config)))
})

const scan = Effect.gen(function* () {
  const storedFiles = yield* StoredFiles

  const asset = yield* Schema.decodeEffect(PdfAsset)({
    id: ContentAssetId.make(yield* World.newUuid),
    storageKey: `test/${yield* World.newUuid}.pdf`,
    mediaType: 'application/pdf',
    size: pdfBytes.byteLength,
    pageCount: 7,
  })

  yield* storeInServerBucket(asset.storageKey)
  yield* storedFiles.add(asset)

  const documentId = yield* SourceWorld.storedDocument(`scan-${yield* World.newUuid}`)

  const editionId = yield* SourceWorld.storedEdition(documentId, {
    availability: 'pdf_only',
    pdfAssetId: Option.some(asset.id),
  })

  yield* SourceFixtures.publishEdition(editionId)
  yield* SourceFixtures.makeCurrentEdition(documentId, editionId)

  return documentId
})

const missingDocumentId = ReferenceDocumentId.make('0198a000-0000-7000-8000-000000000001')
const address = DocumentSectionAddress.make('art:5')

integration('ReferenceCatalogueHandlers', shared => {
  shared.layer(FetchHttpClient.layer)(it => {
    it.effect('refuses a visitor who is not signed in', () =>
      Effect.gen(function* () {
        const client = yield* Visitors.signedOutClient

        expect(
          yield* Effect.flip(client.ContentCatalogue.ListContentDocuments({ query: {} })),
        ).toEqual(new Unauthenticated())
      }),
    )
  })

  shared.layer(Visitors.catalogueRuntime)(it => {
    it.effect('refuses every read without a content permission', () =>
      Effect.gen(function* () {
        const { client } = yield* Visitors.outsiderVisitor
        const params = { documentId: missingDocumentId }

        const reads = [
          Effect.flip(client.ContentCatalogue.ListContentDocuments({ query: {} })),
          Effect.flip(
            client.ContentCatalogue.GetCatalogueDocumentFragment({ params, query: { address } }),
          ),
          Effect.flip(
            client.ContentCatalogue.SearchDocumentUnits({ params, query: { search: 'art. 5' } }),
          ),
          Effect.flip(client.ContentCatalogue.GetCatalogueDocumentSections({ params })),
          Effect.flip(client.ContentCatalogue.GetCatalogueDocumentPdf({ params })),
          Effect.flip(client.ContentCatalogue.ListContentPaths({ query: {} })),
        ]

        expect(yield* Effect.all(reads)).toEqual(reads.map(() => new StaffPermissionRequired()))
      }),
    )

    it.effect('serves a document, its units in document order and its paths', () =>
      Effect.gen(function* () {
        const { client } = yield* Visitors.editorVisitor
        const { documentId, editionId } = yield* statute
        const pathId = yield* pathOf(examConfiguration)
        const params = { documentId }
        const edition = { id: editionId, label: 'Current' }

        yield* SourceFixtures.attachPathDocument(pathId, documentId)

        expect(
          (yield* client.ContentCatalogue.ListContentDocuments({ query: { id: documentId } })).data,
        ).toMatchObject([
          {
            id: documentId,
            paths: [{ id: pathId }],
            currentEdition: { ...edition, hasStructure: true, pageCount: null },
          },
        ])
        expect(
          (yield* client.ContentCatalogue.ListContentPaths({ query: { id: pathId } })).data.map(
            path => path.id,
          ),
        ).toEqual([pathId])

        const fragment = yield* client.ContentCatalogue.GetCatalogueDocumentFragment({
          params,
          query: { address },
        })

        expect(fragment.edition).toEqual(edition)
        expect(fragment.sections.map(section => section.address)).toEqual([
          'art:5',
          'art:5/ust:1',
          'art:5/ust:1/txt:1',
          'art:5/ust:2',
        ])

        const matches = yield* client.ContentCatalogue.SearchDocumentUnits({
          params,
          query: { search: 'art. 5 ust. 2' },
        })

        expect(matches.data[0]).toMatchObject({
          address: 'art:5/ust:2',
          editionId,
          approximate: false,
        })
        const whole = yield* client.ContentCatalogue.GetCatalogueDocumentSections({ params })

        expect(whole.edition).toEqual(edition)
        expect(whole.sections.map(section => section.address)).toEqual([
          'art:5',
          'art:5/ust:1',
          'art:5/ust:1/txt:1',
          'art:5/ust:2',
          'art:6',
          'art:10',
        ])
      }),
    )

    it.effect('serves the bytes of the current PDF', () =>
      Effect.gen(function* () {
        const { client } = yield* Visitors.editorVisitor
        const documentId = yield* scan

        const { url } = yield* client.ContentCatalogue.GetCatalogueDocumentPdf({
          params: { documentId },
        })

        const body = yield* HttpClient.get(url).pipe(
          Effect.flatMap(response => response.arrayBuffer),
          Effect.provide(FetchHttpClient.layer),
        )

        expect(new Uint8Array(body)).toEqual(pdfBytes)
      }),
    )

    it.effect('has no answer for material the current edition does not hold', () =>
      Effect.gen(function* () {
        const { client } = yield* Visitors.editorVisitor
        const { documentId } = yield* statute
        const scanned = yield* scan

        const reads = [
          Effect.flip(
            client.ContentCatalogue.GetCatalogueDocumentFragment({
              params: { documentId },
              query: { address: DocumentSectionAddress.make('art:99') },
            }),
          ),
          Effect.flip(
            client.ContentCatalogue.GetCatalogueDocumentSections({
              params: { documentId: missingDocumentId },
            }),
          ),
          Effect.flip(
            client.ContentCatalogue.GetCatalogueDocumentSections({
              params: { documentId: scanned },
            }),
          ),
          Effect.flip(client.ContentCatalogue.GetCatalogueDocumentPdf({ params: { documentId } })),
        ]

        expect(yield* Effect.all(reads)).toEqual(
          reads.map(() => new CatalogueDocumentMaterialNotFound()),
        )
      }),
    )
  })
})
