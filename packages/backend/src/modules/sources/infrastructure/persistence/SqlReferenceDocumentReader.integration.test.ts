import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer, Option } from 'effect'
import * as Qualifications from '~backend/modules/qualifications/layers.js'
import * as SqlStoredFiles from '~backend/runtime/storage/SqlStoredFiles.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'

import { EditionRepository } from '../../application/ports/EditionRepository.js'
import { ReferenceDocumentReader } from '../../application/ports/ReferenceDocumentReader.js'
import { inDocumentOrder } from '../../domain/DocumentSectionRules.js'
import * as Sources from '../../layers.js'
import { address, learner, section } from '../../testing/SourceSamples.js'
import * as SourceWorld from '../../testing/SourceWorld.js'

const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000001')

const sections = [section('art:1'), section('art:1/pkt:1', { parent: 'art:1' }), section('art:2')]

const world = Effect.gen(function* () {
  const editionRepository = yield* EditionRepository
  const documentId = yield* SourceWorld.storedDocument('probe-path')

  const editionId = yield* SourceWorld.storedEdition(documentId, {
    availability: 'full_content',
    pdfAssetId: Option.some(yield* SourceWorld.storedPdf(3)),
  })

  yield* SourceWorld.storedSections(editionId, sections)
  yield* editionRepository.publish(editionId)
  yield* editionRepository.makeCurrent(documentId, editionId)
  yield* SourceFixtures.attachPathDocument(pathId, documentId)

  return { documentId, editionId }
})

const database = onTestDatabase(
  Layer.mergeAll(
    Sources.adapters,
    SqlStoredFiles.layer,
    Qualifications.services.pipe(Layer.provide(Qualifications.adapters)),
  ),
)

integration('the SQL reference document reader', shared => {
  shared.layer(database)(it => {
    it.effect('reads the published documents of a path', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const referenceDocumentReader = yield* ReferenceDocumentReader
          const { documentId, editionId } = yield* world

          const page = yield* referenceDocumentReader.pathDocuments(learner, pathId, {
            limit: PageLimit.make(100),
          })

          const summary = page.data.find(document => document.id === documentId)

          expect(summary).toMatchObject({ editionLabel: '2025' })

          const code = summary!.code

          const found = yield* referenceDocumentReader.pathDocument(
            learner,
            pathId,
            code,
            Option.none(),
          )

          expect(found).toMatchObject(Option.some({ edition: { id: editionId } }))
          expect(
            yield* referenceDocumentReader.pathDocument(
              learner,
              pathId,
              code,
              Option.some(editionId),
            ),
          ).toEqual(found)

          const packaged = yield* referenceDocumentReader.packageDocuments(learner, pathId)

          expect(packaged.find(document => document.id === documentId)?.pdf).toEqual(
            Option.some({ pageCount: 3, size: 10 }),
          )
        }),
      ),
    )

    it.effect('counts the pages of every official file a package takes', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const referenceDocumentReader = yield* ReferenceDocumentReader
          const editionRepository = yield* EditionRepository
          const documentId = yield* SourceWorld.storedDocument('probe-files')
          const files = [yield* SourceWorld.storedPdf(4), yield* SourceWorld.storedPdf(2)]

          const editionId = yield* SourceWorld.storedEdition(documentId, {
            availability: 'full_content',
            pdfAssetId: Option.some(files[0]!),
          })

          yield* editionRepository.recordOfficialFiles(
            editionId,
            files.map((assetId, position) => ({
              assetId,
              position,
              title: `File ${position}`,
              sourceUrl: `https://example.org/${position}`,
            })),
          )
          yield* editionRepository.publish(editionId)
          yield* editionRepository.makeCurrent(documentId, editionId)
          yield* SourceFixtures.attachPathDocument(pathId, documentId)

          const packaged = yield* referenceDocumentReader.packageDocuments(learner, pathId)

          expect(packaged.find(document => document.id === documentId)?.pdf).toEqual(
            Option.some({ pageCount: 6, size: 10 }),
          )
        }),
      ),
    )

    it.effect('hides drafts and unassigned documents, keeping the order of the path', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const referenceDocumentReader = yield* ReferenceDocumentReader
          const editionRepository = yield* EditionRepository
          const first = yield* world

          const draft = yield* SourceWorld.storedEdition(first.documentId)

          const unassigned = yield* SourceWorld.storedDocument('probe-unassigned')
          const unassignedEdition = yield* SourceWorld.storedEdition(unassigned)

          yield* editionRepository.publish(unassignedEdition)
          yield* editionRepository.makeCurrent(unassigned, unassignedEdition)

          const second = yield* SourceWorld.storedDocument('probe-second')
          const secondEdition = yield* SourceWorld.storedEdition(second)

          yield* editionRepository.publish(secondEdition)
          yield* editionRepository.makeCurrent(second, secondEdition)
          yield* SourceFixtures.attachPathDocument(pathId, second)

          const listed = yield* referenceDocumentReader.pathDocuments(learner, pathId, {
            limit: PageLimit.make(100),
          })

          const packaged = yield* referenceDocumentReader.packageDocuments(learner, pathId)
          const ids = listed.data.map(document => document.id)

          expect(ids).not.toContain(unassigned)
          expect(ids.indexOf(first.documentId)).toBeLessThan(ids.indexOf(second))
          expect(packaged.map(document => document.id)).toEqual(ids)

          const summary = listed.data.find(document => document.id === first.documentId)

          expect(
            yield* referenceDocumentReader.pathDocument(
              learner,
              pathId,
              summary!.code,
              Option.some(draft),
            ),
          ).toEqual(Option.none())
        }),
      ),
    )

    it.effect('reads sections in their order, or the ones asked for', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const referenceDocumentReader = yield* ReferenceDocumentReader
          const documentId = yield* SourceWorld.storedDocument('probe-sections')
          const editionId = yield* SourceWorld.storedEdition(documentId)

          yield* SourceWorld.storedSections(editionId, sections)

          expect(
            inDocumentOrder(
              yield* referenceDocumentReader.siblingOrderedEditionSections(editionId),
            ),
          ).toEqual(sections)
          expect(
            yield* referenceDocumentReader.editionSectionsAt(editionId, [address('art:2')]),
          ).toEqual([sections[2]])
          expect(yield* referenceDocumentReader.documentsExist([documentId])).toBe(true)
          expect(
            yield* referenceDocumentReader.documentsExist([
              documentId,
              ReferenceDocumentId.make('0198a000-0000-7000-8000-0000000000ff'),
            ]),
          ).toBe(false)
        }),
      ),
    )
  })
})
