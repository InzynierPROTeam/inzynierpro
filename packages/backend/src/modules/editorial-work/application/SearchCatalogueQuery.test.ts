import { describe, expect, it } from '@effect/vitest'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { Effect, Layer } from 'effect'
import { EditorialQuestions } from '~backend/modules/learning-content/public.js'
import { StaffPermissionMissing } from '~backend/modules/staff/public.js'

import * as Ports from '../testing/WorkItemPorts.js'
import * as SearchCatalogueQuery from './SearchCatalogueQuery.js'

const answer = Ports.pageOf()

describe('SearchCatalogueQuery', () => {
  it.effect('searches the catalogue for a member who handles work', () =>
    Effect.gen(function* () {
      expect(
        yield* SearchCatalogueQuery.execute({ actorId: Ports.editor, filter: { search: 'belka' } }),
      ).toEqual(answer)
    }).pipe(
      Effect.provide(
        Layer.merge(
          Ports.staffAccess,
          Layer.mock(EditorialQuestions)({ search: () => Effect.succeed(answer) }),
        ),
      ),
    ),
  )

  it.effect('refuses anyone else without searching', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        SearchCatalogueQuery.execute({ actorId: Ports.outsider, filter: { search: 'belka' } }),
      )

      expect(failure).toEqual(new StaffPermissionMissing({ permission: workItemsHandlePermission }))
    }).pipe(Effect.provide(Layer.merge(Ports.staffAccess, Layer.mock(EditorialQuestions)({})))),
  )
})
