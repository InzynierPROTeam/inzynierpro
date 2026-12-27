import { expect } from '@effect/vitest'
import {
  CatalogueCodeExists,
  CatalogueEntryNotFound,
  CataloguePathExists,
} from '@inzpro/api-contracts/modules/path-catalogue/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import {
  contentEditPermission,
  sourcesManagePermission,
  type UserAccess,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Effect } from 'effect'
import { examConfiguration } from '~backend/testing/ExamContent.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffModule, staffVisitor } from '~backend/testing/StaffVisitors.js'
import { anonymousClient, signedInVisitor } from '~backend/testing/TestVisitor.js'

const managing: UserAccess = { role: staffRole, permissions: [sourcesManagePermission] }

const editing: UserAccess = { role: staffRole, permissions: [contentEditPermission] }

const unknownSpecializationId = SpecializationId.make('60000000-0000-7000-8000-0000000000ff')

integration('the path catalogue', shared => {
  shared.layer(onTestDatabase(staffModule))(it => {
    it.effect('is managed only with the sources permission', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(editing)

        const refused = yield* Effect.flip(client.AdminPathCatalogue.GetPathCatalogue())

        expect(refused).toEqual(new StaffPermissionRequired())
      }),
    )

    it.effect('renames and describes a specialization without touching its code', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(managing)
        const before = yield* client.AdminPathCatalogue.GetPathCatalogue()
        const [specialization] = before.specializations

        if (specialization === undefined) {
          return yield* Effect.die('no specialization')
        }

        const save = (name: string, description: string | null) =>
          client.AdminPathCatalogue.EditSpecialization({
            params: { specializationId: specialization.id },
            payload: { name, description },
          })

        yield* save('Nowa nazwa', 'Opis specjalności.')

        const after = yield* client.AdminPathCatalogue.GetPathCatalogue()

        yield* save(specialization.name, specialization.description)

        expect(after.specializations).toContainEqual({
          ...specialization,
          name: 'Nowa nazwa',
          description: 'Opis specjalności.',
        })

        const missing = yield* Effect.flip(
          client.AdminPathCatalogue.EditSpecialization({
            params: { specializationId: unknownSpecializationId },
            payload: { name: 'Brak', description: null },
          }),
        )

        expect(missing).toEqual(new CatalogueEntryNotFound())
      }),
    )
  })

  shared.layer(onTestDatabase(staffModule))(it => {
    it.effect('adds entries once per code, and builds a path from them', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(managing)
        const before = yield* client.AdminPathCatalogue.GetPathCatalogue()
        const [chamber] = before.chambers

        if (chamber === undefined) {
          return yield* Effect.die('no chamber')
        }

        const specialization = {
          code: 'nowa-specjalnosc',
          name: 'Nowa specjalność',
          description: null,
          generalChamberId: chamber.id,
        }

        const kind = { code: 'nowy-rodzaj', name: 'Nowy rodzaj' }
        const scope = { code: 'nowy-zakres', name: 'Nowy zakres' }

        const addedSpecialization = yield* client.AdminPathCatalogue.CreateSpecialization({
          payload: specialization,
        })

        const addedKind = yield* client.AdminPathCatalogue.CreateQualificationKind({
          payload: kind,
        })

        const addedScope = yield* client.AdminPathCatalogue.CreateQualificationScope({
          payload: scope,
        })

        yield* client.AdminPathCatalogue.CreatePath({
          payload: {
            name: 'Nowa ścieżka',
            specializationId: addedSpecialization.id,
            qualificationKindId: addedKind.id,
            qualificationScopeId: addedScope.id,
          },
        })

        const after = yield* client.AdminPathCatalogue.GetPathCatalogue()

        expect(after.specializations).toContainEqual({
          ...specialization,
          id: addedSpecialization.id,
        })
        expect(after.kinds).toContainEqual({ ...kind, id: addedKind.id })
        expect(after.scopes).toContainEqual({ ...scope, id: addedScope.id })

        const taken = yield* Effect.flip(
          client.AdminPathCatalogue.CreateQualificationKind({ payload: kind }),
        )

        expect(taken).toEqual(new CatalogueCodeExists())
      }),
    )
  })

  shared.layer(onTestDatabase(staffModule))(it => {
    it.effect(
      'hides an unpublished path from onboarding and keeps the assignments made on it',
      () =>
        Effect.gen(function* () {
          const { client } = yield* staffVisitor(managing)
          const visitor = yield* anonymousClient
          const learner = yield* signedInVisitor
          const catalogue = yield* client.AdminPathCatalogue.GetPathCatalogue()

          const taken = new Set(
            catalogue.paths.map(
              path =>
                `${path.specializationId} ${path.qualificationKindId} ${path.qualificationScopeId}`,
            ),
          )

          const chamberId = catalogue.specializations.find(
            specialization => specialization.id === examConfiguration.specializationId,
          )?.generalChamberId

          const combination = catalogue.specializations
            .filter(specialization => specialization.generalChamberId === chamberId)
            .flatMap(specialization =>
              catalogue.kinds.flatMap(kind =>
                catalogue.scopes.map(scope => ({
                  specializationId: specialization.id,
                  qualificationKindId: kind.id,
                  qualificationScopeId: scope.id,
                })),
              ),
            )
            .find(
              candidate =>
                !taken.has(
                  `${candidate.specializationId} ${candidate.qualificationKindId} ${candidate.qualificationScopeId}`,
                ),
            )

          if (combination === undefined) {
            return yield* Effect.die('no free combination')
          }

          const create = client.AdminPathCatalogue.CreatePath({
            payload: { name: 'Ścieżka testowa', ...combination },
          })

          const { id } = yield* create

          expect(yield* Effect.flip(create)).toEqual(new CataloguePathExists())

          const publish = (published: boolean) =>
            client.AdminPathCatalogue.SetPathPublication({
              params: { pathId: id },
              payload: { published },
            })

          const offered = visitor.QualificationPaths.ResolveQualificationPath({
            query: combination,
          })

          expect((yield* offered).path).toBeNull()

          yield* publish(true)

          expect((yield* offered).path?.id).toBe(id)

          yield* learner.client.Preparation.CompleteOnboarding({
            payload: { ...examConfiguration, ...combination },
          })

          yield* publish(false)

          const after = yield* client.AdminPathCatalogue.GetPathCatalogue()
          const mine = yield* learner.client.Preparation.GetPaths({ query: {} })

          expect((yield* offered).path).toBeNull()
          expect(after.paths.find(path => path.id === id)).toMatchObject({
            published: false,
            assignmentCount: 1,
          })
          expect(JSON.stringify(mine)).toContain(id)
        }),
    )
  })
})
