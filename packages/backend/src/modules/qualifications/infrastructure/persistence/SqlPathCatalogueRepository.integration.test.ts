import { expect } from '@effect/vitest'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Effect, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'

import { PathCatalogueReader } from '../../application/ports/PathCatalogueReader.js'
import { PathCatalogueRepository } from '../../application/ports/PathCatalogueRepository.js'
import * as Qualifications from '../../layers.js'

const unknownPathId = QualificationPathId.make('10000000-0000-7000-8000-0000000000ff')

const unknownSpecializationId = SpecializationId.make('60000000-0000-7000-8000-0000000000ff')

const catalogue = PathCatalogueReader.use(reader => reader.catalogue)

integration('the path catalogue repository', shared => {
  shared.layer(onTestDatabase(Qualifications.adapters))(it => {
    it.effect('renames entries, keeping their codes', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const pathCatalogueRepository = yield* PathCatalogueRepository
          const before = yield* catalogue
          const [specialization] = before.specializations
          const [kind] = before.kinds
          const [scope] = before.scopes

          if (!specialization || !kind || !scope) {
            return yield* Effect.die('empty catalogue')
          }

          yield* pathCatalogueRepository.editSpecialization(specialization.id, {
            name: 'Specjalność',
            description: Option.some('Opis'),
          })
          yield* pathCatalogueRepository.editKind(kind.id, 'Rodzaj')
          yield* pathCatalogueRepository.editScope(scope.id, 'Zakres')

          const after = yield* catalogue

          expect(after.specializations).toContainEqual({
            ...specialization,
            name: 'Specjalność',
            description: Option.some('Opis'),
          })
          expect(after.kinds).toContainEqual({ ...kind, name: 'Rodzaj' })
          expect(after.scopes).toContainEqual({ ...scope, name: 'Zakres' })
        }),
      ),
    )

    it.effect('adds nothing under a code that is already taken', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const pathCatalogueRepository = yield* PathCatalogueRepository
          const before = yield* catalogue
          const [specialization] = before.specializations
          const [kind] = before.kinds
          const [scope] = before.scopes

          if (!specialization || !kind || !scope) {
            return yield* Effect.die('empty catalogue')
          }

          expect(yield* pathCatalogueRepository.hasChamber(specialization.generalChamberId)).toBe(
            true,
          )
          expect(yield* pathCatalogueRepository.createSpecialization(specialization)).toEqual(
            Option.none(),
          )
          expect(yield* pathCatalogueRepository.createKind(kind)).toEqual(Option.none())
          expect(yield* pathCatalogueRepository.createScope(scope)).toEqual(Option.none())
          expect(yield* catalogue).toEqual(before)
        }),
      ),
    )

    it.effect('creates a path once per combination and changes its publication', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const pathCatalogueRepository = yield* PathCatalogueRepository
          const [taken] = (yield* catalogue).paths

          if (!taken) {
            return yield* Effect.die('no path')
          }

          const parts = {
            name: 'Powtórka',
            specializationId: taken.specializationId,
            qualificationKindId: taken.qualificationKindId,
            qualificationScopeId: taken.qualificationScopeId,
          }

          expect(yield* pathCatalogueRepository.hasParts(parts)).toBe(true)
          expect(
            yield* pathCatalogueRepository.hasParts({
              ...parts,
              specializationId: unknownSpecializationId,
            }),
          ).toBe(false)
          expect(yield* pathCatalogueRepository.createPath(parts)).toEqual(Option.none())
          expect(yield* pathCatalogueRepository.setPublished(taken.id, !taken.published)).toBe(true)
          expect(yield* pathCatalogueRepository.setPublished(unknownPathId, false)).toBe(false)
          expect((yield* catalogue).paths.find(path => path.id === taken.id)?.published).toBe(
            !taken.published,
          )
        }),
      ),
    )
  })
})
