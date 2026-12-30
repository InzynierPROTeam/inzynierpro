import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { Array as Arr, Effect, Option } from 'effect'
import * as SourceWorld from '~backend/modules/sources/testing/SourceWorld.js'
import {
  addExamDocument,
  examConfiguration,
  examRuntime,
  otherExamConfiguration,
  pathOf,
} from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'

import { ReferenceCatalogueReader } from '../../application/ports/ReferenceCatalogueReader.js'
import * as Statements from '../../testing/CatalogueFixtureStatements.js'
import * as Catalogue from '../../testing/CataloguePorts.js'
import * as World from '../../testing/CatalogueWorld.js'

const limit = PageLimit.make(10)

const address = (value: string) => DocumentSectionAddress.make(value)

const statute = Effect.gen(function* () {
  const code = `catalogue-${yield* World.newUuid}`
  const documentId = yield* SourceWorld.storedDocument(code)

  const replaced = yield* SourceWorld.storedEdition(documentId, { availability: 'full_content' })

  yield* SourceWorld.storedSections(replaced, [
    Catalogue.sectionAt('art:5'),
    Catalogue.sectionAt('art:9'),
  ])
  yield* SourceFixtures.publishEdition(replaced)

  const editionId = yield* SourceWorld.storedEdition(documentId, {
    availability: 'full_content',
    label: 'Current',
  })

  yield* SourceWorld.storedSections(editionId, [
    Catalogue.sectionAt('art:5'),
    Catalogue.sectionAt('art:5/ust:1', 'art:5'),
    Catalogue.sectionAt('art:5/ust:1/txt:1', 'art:5/ust:1'),
    Catalogue.sectionAt('art:6'),
  ])
  yield* SourceFixtures.publishEdition(editionId)
  yield* SourceFixtures.makeCurrentEdition(documentId, editionId)

  return { code, documentId, editionId, replacedId: replaced }
})

integration('SqlReferenceCatalogueReader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('ranks an exact unit address in the current edition', () =>
      Effect.gen(function* () {
        const referenceCatalogueReader = yield* ReferenceCatalogueReader
        const { documentId } = yield* statute

        const page = yield* referenceCatalogueReader.ranked({
          kind: 'fragment',
          documentId,
          search: 'art. 5 ust. 1',
        })

        expect(page.data[0]).toMatchObject({
          ownerId: documentId,
          entryKey: 'art:5/ust:1',
          approximate: false,
          reasons: ['address'],
        })
      }),
    )

    it.effect('lists a document with its published current edition and its paths', () =>
      Effect.gen(function* () {
        const referenceCatalogueReader = yield* ReferenceCatalogueReader
        const { code, documentId, editionId } = yield* statute
        const pathId = yield* pathOf(examConfiguration)
        const otherPathId = yield* pathOf(otherExamConfiguration)
        const unrelated = yield* addExamDocument(otherPathId)

        yield* SourceFixtures.attachPathDocument(pathId, documentId)

        const statements = yield* Statements.referenceCatalogueStatements

        expect(yield* statements.findDocumentPaths([documentId])).toMatchObject([
          { documentId, id: pathId },
        ])

        const page = yield* referenceCatalogueReader.documents({ id: documentId, limit })

        expect(page.meta.total).toBe(1)
        expect(page.data).toMatchObject([
          {
            id: documentId,
            abbreviation: code,
            title: `Title of ${code}`,
            paths: [{ id: pathId }],
            currentEdition: Option.some({
              id: editionId,
              label: 'Current',
              hasStructure: true,
              pageCount: Option.none(),
            }),
          },
        ])
        expect(
          (yield* referenceCatalogueReader.documents({ id: unrelated, limit })).data,
        ).toMatchObject([{ paths: [{ id: otherPathId }], currentEdition: Option.none() }])
        expect(
          (yield* referenceCatalogueReader.documents({
            search: ` TITLE OF ${code.toUpperCase()} `,
            limit,
          })).data.map(document => document.id),
        ).toEqual([documentId])
        expect(
          (yield* referenceCatalogueReader.documents({ search: `no-${code}`, limit })).meta.total,
        ).toBe(0)
      }),
    )

    it.effect('reads units of the current edition of the asked document only', () =>
      Effect.gen(function* () {
        const referenceCatalogueReader = yield* ReferenceCatalogueReader
        const { documentId, editionId } = yield* statute

        yield* statute

        const fragment = Option.getOrThrow(
          yield* referenceCatalogueReader.fragmentSource(
            documentId,
            address('art:5'),
            Option.none(),
          ),
        )

        expect(fragment.edition).toEqual({ id: editionId, label: 'Current' })
        expect(fragment.root.address).toBe('art:5')
        expect(fragment.sections.map(section => section.address).sort()).toEqual([
          'art:5',
          'art:5/ust:1',
          'art:5/ust:1/txt:1',
        ])
        expect(
          yield* referenceCatalogueReader.fragmentSource(
            documentId,
            address('art:9'),
            Option.none(),
          ),
        ).toEqual(Option.none())

        const whole = Option.getOrThrow(
          yield* referenceCatalogueReader.siblingOrderedSections(documentId),
        )

        expect(whole.edition).toEqual({ id: editionId, label: 'Current' })
        expect(whole.sections.map(section => section.address).sort()).toEqual([
          'art:5',
          'art:5/ust:1',
          'art:5/ust:1/txt:1',
          'art:6',
        ])
      }),
    )

    it.effect('has no units or PDF while the edition is not published', () =>
      Effect.gen(function* () {
        const referenceCatalogueReader = yield* ReferenceCatalogueReader
        const documentId = yield* SourceWorld.storedDocument(`draft-${yield* World.newUuid}`)

        const editionId = yield* SourceWorld.storedEdition(documentId, {
          availability: 'full_content',
        })

        yield* SourceWorld.storedSections(editionId)
        yield* SourceFixtures.makeCurrentEdition(documentId, editionId)

        expect(
          (yield* referenceCatalogueReader.documents({ id: documentId, limit })).data,
        ).toMatchObject([{ currentEdition: Option.none() }])
        expect(yield* referenceCatalogueReader.siblingOrderedSections(documentId)).toEqual(
          Option.none(),
        )
        expect(
          yield* referenceCatalogueReader.fragmentSource(
            documentId,
            address('art:1'),
            Option.none(),
          ),
        ).toEqual(Option.none())
        expect(yield* referenceCatalogueReader.documentPdfStorageKey(documentId)).toEqual(
          Option.none(),
        )
      }),
    )

    it.effect('serves the PDF of the current edition with its page count', () =>
      Effect.gen(function* () {
        const referenceCatalogueReader = yield* ReferenceCatalogueReader
        const documentId = yield* SourceWorld.storedDocument(`scan-${yield* World.newUuid}`)

        const editionId = yield* SourceWorld.storedEdition(documentId, {
          availability: 'pdf_only',
          pdfAssetId: Option.some(yield* SourceWorld.storedPdf(81)),
        })

        yield* SourceFixtures.publishEdition(editionId)
        yield* SourceFixtures.makeCurrentEdition(documentId, editionId)

        const { documentId: textOnly } = yield* statute
        const described = yield* SourceWorld.storedDocument(`meta-${yield* World.newUuid}`)

        const description = yield* SourceWorld.storedEdition(described, {
          availability: 'metadata_only',
          pdfAssetId: Option.some(yield* SourceWorld.storedPdf(82)),
        })

        yield* SourceFixtures.publishEdition(description)
        yield* SourceFixtures.makeCurrentEdition(described, description)

        expect(yield* referenceCatalogueReader.documentPdfStorageKey(described)).toEqual(
          Option.none(),
        )

        expect(yield* referenceCatalogueReader.documentPdfStorageKey(documentId)).toEqual(
          Option.some('probe/sources/81'),
        )
        expect(yield* referenceCatalogueReader.documentPdfStorageKey(textOnly)).toEqual(
          Option.none(),
        )
        expect(
          (yield* referenceCatalogueReader.documents({ id: documentId, limit })).data,
        ).toMatchObject([
          { currentEdition: Option.some({ hasStructure: false, pageCount: Option.some(81) }) },
        ])
      }),
    )

    it.effect('finds paths by name or identifier', () =>
      Effect.gen(function* () {
        const referenceCatalogueReader = yield* ReferenceCatalogueReader
        const pathId = yield* pathOf(examConfiguration)

        const path = Arr.getUnsafe(
          (yield* referenceCatalogueReader.paths({ id: pathId, limit })).data,
          0,
        )

        expect(path.id).toBe(pathId)
        expect(
          (yield* referenceCatalogueReader.paths({ search: path.name.toUpperCase(), limit })).data,
        ).toContainEqual(path)
        expect(
          (yield* referenceCatalogueReader.paths({ search: 'nie ma takiej', limit })).meta.total,
        ).toBe(0)
      }),
    )

    it.effect('reads a unit of the edition asked for', () =>
      Effect.gen(function* () {
        const referenceCatalogueReader = yield* ReferenceCatalogueReader
        const { documentId, editionId, replacedId } = yield* statute

        const older = yield* referenceCatalogueReader.fragmentSource(
          documentId,
          address('art:9'),
          Option.some(replacedId),
        )

        const other = yield* statute

        const foreign = yield* referenceCatalogueReader.fragmentSource(
          documentId,
          address('art:5'),
          Option.some(other.editionId),
        )

        expect(Option.map(older, found => found.edition.id)).toEqual(Option.some(replacedId))
        expect(editionId).not.toBe(replacedId)
        expect(foreign).toEqual(Option.none())
      }),
    )

    it.effect('lists documents of a path', () =>
      Effect.gen(function* () {
        const referenceCatalogueReader = yield* ReferenceCatalogueReader
        const { documentId } = yield* statute
        const pathId = yield* pathOf(examConfiguration)
        const otherPathId = yield* pathOf(otherExamConfiguration)

        yield* SourceFixtures.attachPathDocument(pathId, documentId)

        const listed = yield* referenceCatalogueReader.documents({ id: documentId, pathId, limit })

        const elsewhere = yield* referenceCatalogueReader.documents({
          id: documentId,
          pathId: otherPathId,
          limit,
        })

        expect(listed.meta.total).toBe(1)
        expect(elsewhere.meta.total).toBe(0)
      }),
    )

    it.effect('finds units of current editions by their text, address and path', () =>
      Effect.gen(function* () {
        const referenceCatalogueReader = yield* ReferenceCatalogueReader
        const { documentId, editionId } = yield* statute
        const pathId = yield* pathOf(examConfiguration)

        const found = (filter: Parameters<typeof referenceCatalogueReader.fragments>[0]) =>
          referenceCatalogueReader
            .fragments({ documentId, limit, ...filter })
            .pipe(Effect.map(page => page.data.map(unit => unit.address)))

        expect(yield* found({ address: address('art:5') })).toEqual([
          'art:5',
          'art:5/ust:1',
          'art:5/ust:1/txt:1',
        ])
        expect(yield* found({ search: 'nie ma takiego' })).toEqual([])
        expect(yield* found({ pathId })).toEqual([])

        yield* SourceFixtures.attachPathDocument(pathId, documentId)

        const page = yield* referenceCatalogueReader.fragments({
          documentId,
          pathId,
          limit: PageLimit.make(1),
        })

        expect(page.meta.total).toBe(4)
        expect(page.data).toMatchObject([{ documentId, editionId, address: 'art:5' }])
      }),
    )
  })
})
