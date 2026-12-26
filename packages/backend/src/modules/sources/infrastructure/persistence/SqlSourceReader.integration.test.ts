import { expect } from '@effect/vitest'
import { PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Effect, Option } from 'effect'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'

import { EditionRepository } from '../../application/ports/EditionRepository.js'
import { SourceReader } from '../../application/ports/SourceReader.js'
import { relocationChain } from '../../domain/editions/RelocationRules.js'
import { address, day, section } from '../../testing/SourceSamples.js'
import * as SourceWorld from '../../testing/SourceWorld.js'

const identifier = EliIdentifier.make('DU/1901/2')

const move = (from: string, to: string) => ({
  fromAddress: address(from),
  toAddress: address(to),
  reason: 'moved',
})

const world = Effect.gen(function* () {
  const editionRepository = yield* EditionRepository

  const documentId = yield* SourceWorld.storedDocument('probe-read', {
    eliIdentifier: Option.some(identifier),
  })

  const older = yield* SourceWorld.storedEdition(documentId, {
    effectiveFrom: day('2001-01-01'),
    baseText: Option.some(identifier),
    stateDate: Option.some(day('2001-02-01')),
    pdfAssetId: Option.some(yield* SourceWorld.storedPdf(9)),
  })

  const draft = yield* SourceWorld.storedEdition(documentId, { effectiveFrom: day('2002-01-01') })
  const newest = yield* SourceWorld.storedEdition(documentId, { effectiveFrom: day('2003-01-01') })

  yield* SourceWorld.storedSections(older)
  yield* SourceWorld.storedSections(newest, [section('art:3')])
  yield* editionRepository.publish(older)
  yield* editionRepository.addRelocation(draft, older, move('art:1', 'art:2'))
  yield* editionRepository.addRelocation(newest, draft, move('art:2', 'art:3'))

  return { documentId, older, draft, newest }
})

integration('the SQL source reader', shared => {
  shared.layer(SourceWorld.database)(it => {
    it.effect('finds a document by id, code and ELI identifier and lists it', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const sourceReader = yield* SourceReader
          const { documentId } = yield* world
          const found = Option.getOrThrow(yield* sourceReader.find(documentId))

          expect(yield* sourceReader.byCode(found.code)).toEqual(Option.some(found))
          expect(yield* sourceReader.byEliIdentifier(identifier)).toEqual(Option.some(found))

          const listed: Array<typeof found> = []
          let page = 1
          let total = 0

          do {
            const result = yield* sourceReader.list(
              { page: PageNumber.make(page++), limit: PageLimit.make(100) },
              Option.none(),
            )

            listed.push(...result.data)
            total = result.meta.total
          } while (listed.length < total && listed.every(document => document.id !== documentId))

          expect(listed).toContainEqual(found)
          expect(
            (yield* sourceReader.list({}, Option.some(found.code.toUpperCase()))).data,
          ).toEqual([found])
        }),
      ),
    )

    it.effect('tells the editions of a document apart', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const sourceReader = yield* SourceReader
          const { documentId, older, draft, newest } = yield* world
          const page = yield* sourceReader.editions(documentId, {})

          expect(page.data.map(edition => edition.id).toSorted()).toEqual(
            [older, draft, newest].toSorted(),
          )
          expect(yield* sourceReader.hasSections(older)).toBe(true)
          expect(yield* sourceReader.hasSections(draft)).toBe(false)
          expect(
            yield* sourceReader.previousStructuredEdition(
              documentId,
              day('2003-01-01'),
              Option.some(newest),
            ),
          ).toMatchObject(Option.some({ id: older }))
          expect(
            yield* sourceReader.previousStructuredEdition(
              documentId,
              day('2001-01-01'),
              Option.some(older),
            ),
          ).toEqual(Option.none())
          expect(
            yield* sourceReader.previousPublishedStructuredEdition(
              documentId,
              day('2003-01-01'),
              Option.some(newest),
            ),
          ).toMatchObject(Option.some({ id: older }))
          expect(
            yield* sourceReader.matchingBaseEdition(documentId, identifier, day('2001-02-01'), []),
          ).toMatchObject(Option.some({ id: older }))
          expect(
            yield* sourceReader.matchingBaseEdition(documentId, identifier, day('2001-02-01'), [
              'DU/1901/3 art.1',
            ]),
          ).toEqual(Option.none())
        }),
      ),
    )

    it.effect('reads the editions between two with the relocations each records', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const sourceReader = yield* SourceReader
          const { documentId, older, draft, newest } = yield* world

          expect(yield* sourceReader.hasRelocation(draft, address('art:1'))).toBe(true)
          expect(yield* sourceReader.hasRelocation(draft, address('art:9'))).toBe(false)
          expect(yield* sourceReader.editionRelocations(draft)).toEqual([move('art:1', 'art:2')])
          expect((yield* sourceReader.relocations(draft, {})).meta.total).toBe(1)
          expect(yield* sourceReader.comparisonRelocations(newest)).toEqual([
            move('art:2', 'art:3'),
          ])

          const between = yield* sourceReader.relocationsBetween(
            documentId,
            { id: older, effectiveFrom: day('2001-01-01') },
            { id: newest, effectiveFrom: day('2003-01-01') },
          )

          expect(between).toEqual([
            {
              id: draft,
              relocations: [{ ...move('art:1', 'art:2'), fromEditionId: older }],
            },
            {
              id: newest,
              relocations: [{ ...move('art:2', 'art:3'), fromEditionId: draft }],
            },
          ])
          expect(relocationChain(older, between)).toEqual([
            [move('art:1', 'art:2')],
            [move('art:2', 'art:3')],
          ])
        }),
      ),
    )

    it.effect('names the units of an edition that later moves were recorded from', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const sourceReader = yield* SourceReader
          const { older, draft, newest } = yield* world

          expect(yield* sourceReader.relocationSources(older)).toEqual([address('art:1')])
          expect(yield* sourceReader.relocationSources(draft)).toEqual([address('art:2')])
          expect(yield* sourceReader.relocationSources(newest)).toEqual([])
        }),
      ),
    )

    it.effect('compares a unit merged from several by the relocation recorded first', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const sourceReader = yield* SourceReader
          const editionRepository = yield* EditionRepository
          const { draft, newest } = yield* world

          yield* editionRepository.addRelocation(newest, draft, move('art:9', 'art:3'))
          yield* SourceFixtures.backdateSectionRelocation(newest, address('art:9'))

          expect(yield* sourceReader.comparisonRelocations(newest)).toEqual([
            move('art:9', 'art:3'),
          ])
        }),
      ),
    )

    it.effect('matches no edition that has no PDF of its own', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const sourceReader = yield* SourceReader
          const { documentId } = yield* world
          const stateDate = day('2001-03-01')

          yield* SourceWorld.storedEdition(documentId, {
            baseText: Option.some(identifier),
            stateDate: Option.some(stateDate),
          })

          expect(
            yield* sourceReader.matchingBaseEdition(documentId, identifier, stateDate, []),
          ).toEqual(Option.none())
        }),
      ),
    )

    it.effect('matches a published edition before a newer draft of the same base text', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const sourceReader = yield* SourceReader
          const { documentId, older } = yield* world

          yield* SourceWorld.storedEdition(documentId, {
            baseText: Option.some(identifier),
            stateDate: Option.some(day('2001-02-01')),
            pdfAssetId: Option.some(yield* SourceWorld.storedPdf(8)),
          })

          expect(
            yield* sourceReader.matchingBaseEdition(documentId, identifier, day('2001-02-01'), []),
          ).toMatchObject(Option.some({ id: older }))
        }),
      ),
    )

    it.effect('reads the official files of an edition in order', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const sourceReader = yield* SourceReader
          const editionRepository = yield* EditionRepository
          const { draft, older } = yield* world
          const second = yield* SourceWorld.storedPdf(1)
          const third = yield* SourceWorld.storedPdf(2)
          const first = yield* SourceWorld.storedPdf(3)

          const file = (assetId: typeof first, position: number) => ({
            assetId,
            position,
            title: `File ${position}`,
            sourceUrl: `https://example.org/${position}`,
          })

          yield* editionRepository.recordOfficialFiles(draft, [
            file(third, 2),
            file(second, 1),
            file(first, 0),
          ])

          expect(yield* sourceReader.officialFiles(draft)).toEqual([
            { ...file(first, 0), pageCount: 3 },
            { ...file(second, 1), pageCount: 1 },
            { ...file(third, 2), pageCount: 2 },
          ])
          expect(yield* sourceReader.hasOfficialFiles(draft)).toBe(true)
          expect(yield* sourceReader.hasOfficialFiles(older)).toBe(false)
        }),
      ),
    )

    it.effect('takes an edition of the same day as earlier only when its id is lower', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const sourceReader = yield* SourceReader
          const documentId = yield* SourceWorld.storedDocument('probe-same-day')

          const create = Effect.gen(function* () {
            const id = yield* SourceWorld.storedEdition(documentId)
            yield* SourceWorld.storedSections(id)

            return id
          })

          const [first, second] = [yield* create, yield* create].toSorted()

          const previousOf = (id: typeof first) =>
            sourceReader.previousStructuredEdition(documentId, day('2025-01-01'), Option.some(id!))

          expect(yield* previousOf(first)).toEqual(Option.none())
          expect(yield* previousOf(second)).toEqual(Option.some({ id: first }))
          expect(
            yield* sourceReader.previousPublishedStructuredEdition(
              documentId,
              day('2025-01-01'),
              Option.some(second!),
            ),
          ).toEqual(Option.none())
        }),
      ),
    )
  })
})
