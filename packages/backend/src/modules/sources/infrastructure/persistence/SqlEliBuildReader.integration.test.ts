import { expect } from '@effect/vitest'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { Effect, Option } from 'effect'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { EliBuildReader } from '../../application/ports/EliBuildReader.js'
import { EliBuildRepository } from '../../application/ports/EliBuildRepository.js'
import type { EliAmendments } from '../../domain/EliBuildModel.js'
import { report } from '../../testing/EliSamples.js'
import { actId } from '../../testing/EliSamples.js'
import * as SourceWorld from '../../testing/SourceWorld.js'

const byDate: EliAmendments = { mode: 'by_date', stateDate: '2025-01-01' }

integration('the SQL ELI build reader', shared => {
  shared.layer(SourceWorld.database)(it => {
    it.effect('finds the latest build of the same request and the first of an edition', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const eliBuildRepository = yield* EliBuildRepository
          const eliBuildReader = yield* EliBuildReader
          const { userId } = yield* signedInVisitor

          const create = (amendments: Option.Option<EliAmendments>) =>
            eliBuildRepository.create({ actorId: userId, identifier: actId, amendments })

          const first = yield* create(Option.none())
          const second = yield* create(Option.none())
          const amended = yield* create(Option.some(byDate))

          expect(yield* eliBuildReader.latest(actId, Option.none())).toMatchObject(
            Option.some({ id: second.id }),
          )
          expect(yield* eliBuildReader.latest(actId, Option.some(byDate))).toMatchObject(
            Option.some({ id: amended.id, amendments: Option.some(byDate) }),
          )

          const documentId = yield* SourceWorld.storedDocument('probe-first-build')
          const editionId = yield* SourceWorld.storedEdition(documentId)

          expect(yield* eliBuildReader.firstEditionBuild(editionId)).toEqual(Option.none())

          yield* eliBuildRepository.complete(second.id, editionId, report())
          yield* eliBuildRepository.complete(first.id, editionId, report())

          expect(yield* eliBuildReader.firstEditionBuild(editionId)).toEqual(Option.some(first.id))
        }),
      ),
    )

    it.effect('knows whether an edition has an open warning of a kind', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const eliBuildRepository = yield* EliBuildRepository
          const eliBuildReader = yield* EliBuildReader
          const { userId } = yield* signedInVisitor
          const documentId = yield* SourceWorld.storedDocument('probe-open-warning')
          const editionId = yield* SourceWorld.storedEdition(documentId)

          const { id } = yield* eliBuildRepository.create({
            actorId: userId,
            identifier: actId,
            amendments: Option.none(),
          })

          yield* eliBuildRepository.complete(
            id,
            editionId,
            report({
              warnings: [
                {
                  kind: 'empty_unit',
                  address: Option.none(),
                  resolutionAddress: Option.none(),
                  handled: false,
                },
              ],
            }),
          )

          expect(yield* eliBuildReader.hasOpenWarning(editionId, Option.none())).toBe(true)
          expect(
            yield* eliBuildReader.hasOpenWarning(editionId, Option.some('amendment_unresolved')),
          ).toBe(false)
          expect(
            yield* eliBuildReader.find(EliBuildId.make('0198a000-0000-7000-8000-0000000000ff')),
          ).toEqual(Option.none())

          const [warning] = yield* eliBuildReader.editionWarnings(editionId)

          yield* eliBuildRepository.updateWarnings([{ ...warning!, handled: true }])

          expect(yield* eliBuildReader.hasOpenWarning(editionId, Option.none())).toBe(false)
        }),
      ),
    )
  })
})
