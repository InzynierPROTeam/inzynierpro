import { expect } from '@effect/vitest'
import { EliWarningIndex } from '@inzpro/domain/modules/learning-content/eli-build'
import { Effect, Option } from 'effect'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { EliBuildReader } from '../../application/ports/EliBuildReader.js'
import { EliBuildRepository } from '../../application/ports/EliBuildRepository.js'
import { actId, amendingId, report } from '../../testing/EliSamples.js'
import { address } from '../../testing/SourceSamples.js'
import * as SourceWorld from '../../testing/SourceWorld.js'

const warned = report({
  warnings: [
    {
      kind: 'amendment_unresolved',
      instruction: 'by hand',
      address: Option.some(address('art:1')),
      resolutionAddress: Option.none(),
      handled: false,
    },
  ],
  changes: [
    {
      identifier: amendingId,
      article: '1',
      point: 'pint_1',
      instruction: Option.some('repeals art. 2'),
      address: address('art:2'),
    },
  ],
})

const world = Effect.gen(function* () {
  const eliBuildRepository = yield* EliBuildRepository
  const { userId } = yield* signedInVisitor
  const documentId = yield* SourceWorld.storedDocument('probe-builds')
  const editionId = yield* SourceWorld.storedEdition(documentId)

  const create = eliBuildRepository.create({
    actorId: userId,
    identifier: actId,
    amendments: Option.none(),
  })

  return { editionId, build: (yield* create).id, neighbour: (yield* create).id }
})

integration('the SQL ELI build repository', shared => {
  shared.layer(SourceWorld.database)(it => {
    it.effect('completes one build with its report, warnings and changes', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const eliBuildRepository = yield* EliBuildRepository
          const eliBuildReader = yield* EliBuildReader
          const { editionId, build, neighbour } = yield* world

          yield* eliBuildRepository.complete(build, editionId, warned)

          expect(yield* eliBuildReader.find(build)).toMatchObject(
            Option.some({ editionId: Option.some(editionId), report: Option.some(warned) }),
          )
          expect(yield* eliBuildReader.find(neighbour)).toMatchObject(
            Option.some({ editionId: Option.none(), report: Option.none() }),
          )
        }),
      ),
    )

    it.effect('removes the builds of one edition with their warnings and changes', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const eliBuildRepository = yield* EliBuildRepository
          const eliBuildReader = yield* EliBuildReader
          const { editionId, build, neighbour } = yield* world
          const documentId = yield* SourceWorld.storedDocument('probe-other-builds')
          const otherEditionId = yield* SourceWorld.storedEdition(documentId)

          yield* eliBuildRepository.complete(build, editionId, warned)
          yield* eliBuildRepository.complete(neighbour, otherEditionId, warned)

          yield* eliBuildRepository.removeEditionBuilds(editionId)

          expect(yield* eliBuildReader.find(build)).toEqual(Option.none())
          expect(yield* eliBuildReader.find(neighbour)).toMatchObject(
            Option.some({ report: Option.some(warned) }),
          )
        }),
      ),
    )

    it.effect('updates the warnings it is given', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const eliBuildRepository = yield* EliBuildRepository
          const eliBuildReader = yield* EliBuildReader
          const { editionId, build, neighbour } = yield* world

          yield* eliBuildRepository.complete(build, editionId, warned)
          yield* eliBuildRepository.complete(neighbour, editionId, warned)

          const [first] = yield* eliBuildReader.editionWarnings(editionId)

          yield* eliBuildRepository.updateWarnings([
            {
              ...first!,
              handled: true,
              resolutionAddress: Option.some(address('art:3')),
            },
          ])

          const warnings = yield* eliBuildReader.editionWarnings(editionId)

          expect(
            warnings.map(warning => [warning.buildId, warning.index, warning.handled]),
          ).toEqual([
            [build, EliWarningIndex.make(0), true],
            [neighbour, EliWarningIndex.make(0), false],
          ])
        }),
      ),
    )

    it.effect('keeps no failure on a build that already has its edition', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const eliBuildRepository = yield* EliBuildRepository
          const { editionId, build } = yield* world

          yield* eliBuildRepository.complete(build, editionId, report())
          yield* eliBuildRepository.recordFailure(build, 'EliUnavailable')

          expect(yield* SourceFixtures.findBuildFailure(build)).toEqual({
            failureReason: Option.none(),
          })
        }),
      ),
    )

    it.effect('records why one build failed', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const eliBuildRepository = yield* EliBuildRepository
          const { build, neighbour } = yield* world

          yield* eliBuildRepository.recordFailure(build, 'EliUnavailable')

          expect(yield* SourceFixtures.findBuildFailure(build)).toEqual({
            failureReason: Option.some('EliUnavailable'),
          })
          expect(yield* SourceFixtures.findBuildFailure(neighbour)).toEqual({
            failureReason: Option.none(),
          })
        }),
      ),
    )
  })
})
