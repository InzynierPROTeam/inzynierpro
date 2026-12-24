import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { QualificationKindId } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  restrictedQualificationScopeCode,
  unrestrictedQualificationScopeCode,
  QualificationScopeId,
} from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Effect, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'

import { QualificationCatalogueReader } from '../../application/ports/QualificationCatalogueReader.js'
import * as Qualifications from '../../layers.js'

const specializationId = SpecializationId.make('60000000-0000-7000-8000-000000000001')
const otherSpecializationId = SpecializationId.make('60000000-0000-7000-8000-000000000002')
const qualificationKindId = QualificationKindId.make('70000000-0000-7000-8000-000000000001')
const unrestricted = QualificationScopeId.make('80000000-0000-7000-8000-000000000001')
const restricted = QualificationScopeId.make('80000000-0000-7000-8000-000000000002')

const selection = {
  specializationId,
  qualificationKindId,
  qualificationScopeId: unrestricted,
}

const reader = QualificationCatalogueReader

integration('SqlQualificationCatalogueReader', shared => {
  shared.layer(onTestDatabase(Qualifications.adapters))(it => {
    it.effect('offers only what a published path uses, by id, across pages', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const catalogue = yield* reader

          yield* QualificationFixtures.unpublishPathsOf(specializationId)

          const limit = PageLimit.make(2)
          const first = yield* catalogue.specializations({ limit })
          const second = yield* catalogue.specializations({ limit, cursor: first.meta.nextCursor })
          const ids = [...first.data, ...second.data].map(specialization => specialization.id)

          expect(ids).not.toContain(specializationId)
          expect(ids[0]).toBe(otherSpecializationId)
          expect(ids).toEqual(ids.toSorted())
          expect((yield* catalogue.kinds(specializationId, {})).data).toEqual([])
          expect((yield* catalogue.scopes(specializationId, qualificationKindId, {})).data).toEqual(
            [],
          )
          expect((yield* catalogue.kinds(otherSpecializationId, {})).data).not.toEqual([])
        }),
      ),
    )

    it.effect('lists the restricted scope first, across pages', () =>
      Effect.gen(function* () {
        const catalogue = yield* reader
        const limit = PageLimit.make(1)

        const first = yield* catalogue.scopes(specializationId, qualificationKindId, { limit })

        const second = yield* catalogue.scopes(specializationId, qualificationKindId, {
          limit,
          cursor: first.meta.nextCursor,
        })

        expect([...first.data, ...second.data].map(({ id, code }) => ({ id, code }))).toEqual([
          { id: restricted, code: restrictedQualificationScopeCode },
          { id: unrestricted, code: unrestrictedQualificationScopeCode },
        ])
      }),
    )

    it.effect('offers only the scopes published for the chosen kind', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const catalogue = yield* reader
          const path = Option.getOrThrow(yield* catalogue.resolve(selection))

          yield* QualificationFixtures.unpublishPath(path.id)

          const scopes = yield* catalogue.scopes(specializationId, qualificationKindId, {})

          expect(scopes.data.map(scope => scope.id)).toEqual([restricted])
        }),
      ),
    )

    it.effect('resolves a combination to its path only while the path is published', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const catalogue = yield* reader
          const path = Option.getOrThrow(yield* catalogue.resolve(selection))

          expect(path.id).toBe(QualificationPathId.make('10000000-0000-7000-8000-000000000001'))

          yield* QualificationFixtures.unpublishPath(path.id)

          expect(yield* catalogue.resolve(selection)).toEqual(Option.none())
        }),
      ),
    )

    it.effect('pages through every path by id', () =>
      Effect.gen(function* () {
        const catalogue = yield* reader

        const first = yield* catalogue.pathIds(Option.none(), 2)
        const next = yield* catalogue.pathIds(Option.some(first[1]!), 2)
        const both = yield* catalogue.pathIds(Option.none(), 4)

        expect([...first, ...next]).toEqual(both)
        expect(both).toEqual(both.toSorted())
      }),
    )
  })
})
