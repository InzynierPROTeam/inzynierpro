import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { Effect, Option } from 'effect'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'

import { SyllabusReader } from '../../application/ports/SyllabusReader.js'
import { SyllabusRepository } from '../../application/ports/SyllabusRepository.js'
import { day } from '../../testing/SourceSamples.js'
import * as SourceWorld from '../../testing/SourceWorld.js'
import * as SyllabusWorld from '../../testing/SyllabusWorld.js'

const anyValue: unknown = expect.anything()

const page = { limit: PageLimit.make(20), sortBy: undefined, sortDirection: undefined }

integration('the SQL syllabus reader', shared => {
  shared.layer(SourceWorld.database)(it => {
    it.effect('reads an edition with its sessions and finds what preceded a date', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const syllabusReader = yield* SyllabusReader
          const { series, edition } = yield* SyllabusWorld.storedEdition(73)

          expect(yield* syllabusReader.series).toContainEqual(series)
          expect(yield* syllabusReader.findSeries(series.id)).toEqual(Option.some(series))
          expect(yield* syllabusReader.findEdition(edition.id)).toEqual(Option.some(edition))
          expect(yield* syllabusReader.editions(Option.some(series.id), page)).toMatchObject({
            meta: { total: 1 },
            data: [edition],
          })
          expect(yield* syllabusReader.latestEditionUntil(series.id, day('2030-01-01'))).toEqual(
            Option.some(edition.id),
          )
          expect(yield* syllabusReader.latestEditionUntil(series.id, day('2000-01-01'))).toEqual(
            Option.none(),
          )
        }),
      ),
    )

    it.effect('reads the newest interpretation with its items in order', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const syllabusReader = yield* SyllabusReader
          const syllabusRepository = yield* SyllabusRepository
          const { edition } = yield* SyllabusWorld.storedEdition(74)
          const authorId = yield* SyllabusWorld.storedAuthor
          const items = yield* SyllabusWorld.storedItems

          yield* syllabusRepository.addInterpretation({
            editionId: edition.id,
            authorId,
            version: SyllabusWorld.version(1),
            items: [],
          })

          const { id } = yield* syllabusRepository.addInterpretation({
            editionId: edition.id,
            authorId,
            version: SyllabusWorld.version(2),
            items,
          })

          expect(yield* syllabusReader.latestInterpretation(edition.id)).toEqual(
            Option.some({ id, version: 2, items, savedAt: anyValue }),
          )
          const buildId = yield* SyllabusWorld.storedBuild(authorId)

          expect(yield* syllabusReader.buildOutcomes([buildId])).toEqual([
            { buildId, failed: false, editionId: Option.none(), documentId: Option.none() },
          ])
          expect(yield* syllabusReader.buildOutcomes([])).toEqual([])
        }),
      ),
    )
  })
})
