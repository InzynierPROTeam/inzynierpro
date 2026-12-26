import { expect } from '@effect/vitest'
import { Effect, Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'

import { EditionRepository } from '../../application/ports/EditionRepository.js'
import { ReferenceDocumentReader } from '../../application/ports/ReferenceDocumentReader.js'
import { SourceReader } from '../../application/ports/SourceReader.js'
import { address, day, section } from '../../testing/SourceSamples.js'
import * as SourceWorld from '../../testing/SourceWorld.js'

const world = Effect.gen(function* () {
  const documentId = yield* SourceWorld.storedDocument('probe-editions')
  const edition = yield* SourceWorld.storedEdition(documentId)
  const neighbour = yield* SourceWorld.storedEdition(documentId, { label: 'neighbour' })

  yield* SourceWorld.storedSections(edition)
  yield* SourceWorld.storedSections(neighbour)

  return { documentId, edition, neighbour }
})

integration('the SQL edition repository', shared => {
  shared.layer(SourceWorld.database)(it => {
    it.effect('edits, shares, publishes and makes current one edition only', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const editionRepository = yield* EditionRepository
          const sourceReader = yield* SourceReader
          const { documentId, edition, neighbour } = yield* world
          const before = yield* sourceReader.edition(neighbour)

          const changed = SourceWorld.editionDetails({
            label: 'changed',
            effectiveFrom: day('2026-05-01'),
            amendingProvisions: ['DU/1901/1 art.1'],
          })

          yield* editionRepository.lockEdition(edition)
          yield* editionRepository.edit({ ...changed, id: edition })
          yield* editionRepository.share({
            id: edition,
            availability: 'full_content',
            downloadable: false,
          })
          yield* editionRepository.publish(edition)
          yield* editionRepository.makeCurrent(documentId, edition)

          const stored = Option.getOrThrow(yield* sourceReader.edition(edition))

          expect(stored).toMatchObject({ ...changed, availability: 'full_content' })
          expect(Option.isSome(stored.publishedAt)).toBe(true)
          expect(Option.getOrThrow(yield* sourceReader.find(documentId)).currentEditionId).toEqual(
            Option.some(edition),
          )
          expect(yield* sourceReader.edition(neighbour)).toEqual(before)
        }),
      ),
    )

    it.effect('gives an official file to one edition only', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const editionRepository = yield* EditionRepository
          const { edition, neighbour } = yield* world

          const files = [
            {
              assetId: yield* SourceWorld.storedPdf(3),
              position: 0,
              title: 'File',
              sourceUrl: 'https://example.org/file',
            },
          ] as const

          yield* editionRepository.recordOfficialFiles(edition, files)

          expect(
            yield* Effect.flip(editionRepository.recordOfficialFiles(neighbour, files)),
          ).toBeInstanceOf(InfrastructureError)
        }),
      ),
    )

    it.effect('replaces the sections of one edition only', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const referenceDocumentReader = yield* ReferenceDocumentReader
          const { edition, neighbour } = yield* world

          yield* SourceWorld.storedSections(edition, [section('art:2'), section('art:3')])

          const addresses = (id: typeof edition) =>
            Effect.map(referenceDocumentReader.siblingOrderedEditionSections(id), rows =>
              rows.map(row => row.address),
            )

          expect(yield* addresses(edition)).toEqual(['art:2', 'art:3'])
          expect(yield* addresses(neighbour)).toEqual(['art:1'])
        }),
      ),
    )

    it.effect('removes a draft with its sections, official files and relocations', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const editionRepository = yield* EditionRepository
          const referenceDocumentReader = yield* ReferenceDocumentReader
          const sourceReader = yield* SourceReader
          const { edition, neighbour } = yield* world

          const moved = {
            fromAddress: address('art:2'),
            toAddress: address('art:1'),
            reason: 'moved',
          }

          yield* editionRepository.recordOfficialFiles(edition, [
            {
              assetId: yield* SourceWorld.storedPdf(12),
              title: 'Act',
              sourceUrl: 'https://example.org/act.pdf',
              position: 0,
            },
          ])
          yield* editionRepository.addRelocation(edition, neighbour, moved)
          yield* editionRepository.addRelocation(neighbour, neighbour, moved)

          yield* editionRepository.remove(edition)

          expect(yield* sourceReader.edition(edition)).toEqual(Option.none())
          expect(yield* sourceReader.relocationSources(neighbour)).toEqual([address('art:2')])
          expect(yield* sourceReader.editionRelocations(neighbour)).toEqual([moved])
          expect(
            yield* referenceDocumentReader.siblingOrderedEditionSections(neighbour),
          ).toHaveLength(1)
        }),
      ),
    )

    it.effect('retargets and removes one relocation of one edition', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const editionRepository = yield* EditionRepository
          const sourceReader = yield* SourceReader
          const { edition, neighbour } = yield* world

          const move = (from: string, to: string) => ({
            fromAddress: address(from),
            toAddress: address(to),
            reason: 'moved',
          })

          for (const id of [edition, neighbour]) {
            yield* editionRepository.addRelocation(id, neighbour, move('art:1', 'art:2'))
            yield* editionRepository.addRelocation(id, neighbour, move('art:3', 'art:4'))
          }

          yield* editionRepository.retargetRelocation(edition, move('art:1', 'art:9'))
          yield* editionRepository.removeRelocation(edition, address('art:3'))

          expect(yield* sourceReader.editionRelocations(edition)).toEqual([move('art:1', 'art:9')])
          expect(yield* sourceReader.editionRelocations(neighbour)).toEqual([
            move('art:1', 'art:2'),
            move('art:3', 'art:4'),
          ])
        }),
      ),
    )
  })
})
