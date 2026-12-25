import { expect } from '@effect/vitest'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { overlap } from '~backend/testing/Overlap.js'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ReferenceDocumentRepository } from '../../application/ports/ReferenceDocumentRepository.js'
import { SourceReader } from '../../application/ports/SourceReader.js'
import * as SourceWorld from '../../testing/SourceWorld.js'

integration('the SQL reference document repository', shared => {
  shared.layer(SourceWorld.database)(it => {
    it.effect('edits one document and leaves its neighbour as it was', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const referenceDocumentRepository = yield* ReferenceDocumentRepository
          const sourceReader = yield* SourceReader
          const edited = yield* SourceWorld.storedDocument('probe-edited')
          const neighbour = yield* SourceWorld.storedDocument('probe-neighbour')
          const before = yield* sourceReader.find(neighbour)
          const identifier = EliIdentifier.make('DU/1901/1')

          yield* referenceDocumentRepository.lockEliIdentifier(identifier)
          yield* referenceDocumentRepository.edit({
            id: edited,
            kind: 'regulation',
            code: Option.getOrThrow(yield* sourceReader.find(edited)).code,
            abbreviation: 'R',
            title: 'Renamed',
            description: Option.some('About'),
            eliIdentifier: Option.some(identifier),
          })

          expect(Option.getOrThrow(yield* sourceReader.find(edited))).toMatchObject({
            kind: 'regulation',
            title: 'Renamed',
            description: Option.some('About'),
            eliIdentifier: Option.some(identifier),
          })
          expect(yield* sourceReader.find(neighbour)).toEqual(before)
        }),
      ),
    )

    it.effect('makes a second holder of an ELI identifier wait', () =>
      Effect.gen(function* () {
        const referenceDocumentRepository = yield* ReferenceDocumentRepository
        const transaction = yield* Transaction
        const lock = referenceDocumentRepository.lockEliIdentifier(EliIdentifier.make('DU/1901/77'))

        const locked = yield* overlap(lock, transaction.run(lock))

        expect(locked).toHaveLength(2)
      }),
    )
  })
})
