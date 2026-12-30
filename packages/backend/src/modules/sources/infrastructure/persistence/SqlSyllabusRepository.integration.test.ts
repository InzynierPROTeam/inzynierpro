import { expect } from '@effect/vitest'
import { Effect, Option } from 'effect'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'

import { SyllabusReader } from '../../application/ports/SyllabusReader.js'
import { SyllabusRepository } from '../../application/ports/SyllabusRepository.js'
import * as SourceWorld from '../../testing/SourceWorld.js'
import * as SyllabusWorld from '../../testing/SyllabusWorld.js'

const anyValue: unknown = expect.anything()

integration('the SQL syllabus repository', shared => {
  shared.layer(SourceWorld.database)(it => {
    it.effect('keeps one series of a kind and one edition of a number', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const syllabusRepository = yield* SyllabusRepository
          const { series, edition } = yield* SyllabusWorld.storedEdition(71)

          expect(
            yield* syllabusRepository.createSeries({
              generalChamberId: series.generalChamberId,
              kind: series.kind,
              name: 'Again',
            }),
          ).toEqual(Option.none())
          expect(yield* syllabusRepository.createEdition(edition)).toEqual(Option.none())
          expect(yield* syllabusRepository.lockEdition(edition.id)).toBe(true)
        }),
      ),
    )

    it.effect('saves an interpretation without items', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const syllabusRepository = yield* SyllabusRepository
          const syllabusReader = yield* SyllabusReader
          const { edition } = yield* SyllabusWorld.storedEdition(72)

          const { id } = yield* syllabusRepository.addInterpretation({
            editionId: edition.id,
            authorId: yield* SyllabusWorld.storedAuthor,
            version: SyllabusWorld.version(1),
            items: [],
          })

          expect(yield* syllabusReader.latestInterpretation(edition.id)).toEqual(
            Option.some({ id, version: 1, items: [], savedAt: anyValue }),
          )
        }),
      ),
    )
  })
})
