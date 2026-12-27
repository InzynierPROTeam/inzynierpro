import { expect } from '@effect/vitest'
import {
  ManagedOralCategoryNotFound,
  OralCategoryAssignmentInvalid,
  OralCategoryHasQuestions,
} from '@inzpro/api-contracts/modules/oral-categories/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { sourcesManagePermission, type UserAccess } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { integration } from '~backend/testing/SharedApi.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'

import * as Editors from '../testing/Editors.js'
import { categoryWithDrafts } from '../testing/OralCategoryDrafts.js'

const managing: UserAccess = { role: staffRole, permissions: [sourcesManagePermission] }

const firstPathId = QualificationPathId.make('10000000-0000-7000-8000-000000000001')

integration('the oral categories', shared => {
  shared.layer(Editors.editingRuntime)(it => {
    it.effect('are managed only with the sources permission', () =>
      Effect.gen(function* () {
        const { client } = yield* Editors.editor

        const refused = yield* Effect.flip(client.AdminOralCategories.GetManagedOralCategories())

        expect(refused).toEqual(new StaffPermissionRequired())
      }),
    )

    it.effect('are created, described, assigned to a path, ordered and deleted', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(managing)
        const api = client.AdminOralCategories

        const read = (categoryId: string) =>
          api
            .GetManagedOralCategories()
            .pipe(
              Effect.map(({ categories }) =>
                categories.find(category => category.id === categoryId),
              ),
            )

        const { id } = yield* api.CreateOralCategory({
          payload: { name: 'Geodezja', description: null },
        })

        const params = { categoryId: id }

        yield* api.EditOralCategory({
          params,
          payload: { name: 'Geodezja i kartografia', description: 'Pomiary.' },
        })
        yield* api.SetOralCategoryPaths({ params, payload: { pathIds: [firstPathId] } })

        const assigned = yield* read(id)

        expect(assigned).toMatchObject({
          name: 'Geodezja i kartografia',
          description: 'Pomiary.',
          questionCount: 0,
          paths: [{ pathId: firstPathId }],
        })

        const partialOrder = yield* Effect.flip(
          api.ReorderPathOralCategories({
            params: { pathId: firstPathId },
            payload: {
              categoryIds: [OralQuestionCategoryId.make('0198a000-0000-7000-8000-0000000000ff')],
            },
          }),
        )

        expect(partialOrder).toEqual(new OralCategoryAssignmentInvalid())

        yield* api.DeleteOralCategory({ params })

        expect(yield* read(id)).toBeUndefined()
        expect(yield* Effect.flip(api.DeleteOralCategory({ params }))).toEqual(
          new ManagedOralCategoryNotFound(),
        )
      }),
    )

    it.effect('cannot be deleted while they hold questions', () =>
      Effect.gen(function* () {
        const { categoryId } = yield* categoryWithDrafts(['Pytanie'])
        const { client } = yield* staffVisitor(managing)

        const refused = yield* Effect.flip(
          client.AdminOralCategories.DeleteOralCategory({ params: { categoryId } }),
        )

        expect(refused).toEqual(new OralCategoryHasQuestions())
      }),
    )
  })
})
