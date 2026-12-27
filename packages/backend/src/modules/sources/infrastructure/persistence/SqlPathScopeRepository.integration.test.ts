import { expect } from '@effect/vitest'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer } from 'effect'
import * as Qualifications from '~backend/modules/qualifications/layers.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'

import { PathScopeReader } from '../../application/ports/PathScopeReader.js'
import { PathScopeRepository } from '../../application/ports/PathScopeRepository.js'
import * as Sources from '../../layers.js'

const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000001')

const database = onTestDatabase(
  Layer.mergeAll(
    Sources.adapters,
    Qualifications.services.pipe(Layer.provide(Qualifications.adapters)),
  ),
)

integration('the SQL path scope repository', shared => {
  shared.layer(database)(it => {
    it.effect('reorders every list of a path, each keeping its own documents', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const pathScopeReader = yield* PathScopeReader
          const pathScopeRepository = yield* PathScopeRepository

          const listed = pathScopeReader
            .versions(pathId)
            .pipe(
              Effect.map(versions =>
                versions.map(version => version.documents.map(({ documentId }) => documentId)),
              ),
            )

          const before = yield* listed
          const documents = yield* pathScopeReader.documents(pathId)
          const reversed = documents.map(({ id }) => id).toReversed()

          yield* pathScopeRepository.lock(pathId)
          yield* pathScopeRepository.reorder(pathId, reversed)

          const after = yield* listed
          const newest = after[0] ?? []

          expect(after).toEqual(before.map(ids => reversed.filter(id => ids.includes(id))))
          expect((yield* pathScopeReader.documents(pathId)).map(({ id }) => id)).toEqual([
            ...newest,
            ...reversed.filter(id => !newest.includes(id)),
          ])
        }),
      ),
    )
  })
})
