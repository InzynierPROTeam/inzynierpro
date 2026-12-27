import { describe, expect, it } from '@effect/vitest'
import type { Permission } from '@inzpro/domain/common/permission'
import { Effect, Layer } from 'effect'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'
import { StaffAccess, StaffPermissionMissing } from '~backend/modules/staff/public.js'

import * as fix from '../../testing/EditingStubs.js'
import { OralCategoryReader } from '../ports/OralCategoryReader.js'
import * as GetManagedOralCategoriesQuery from './GetManagedOralCategoriesQuery.js'

const world = ({ refused = false } = {}) =>
  Layer.mergeAll(
    Layer.mock(StaffAccess, {
      require: (_, permission: Permission) =>
        refused ? Effect.fail(new StaffPermissionMissing({ permission })) : Effect.void,
    }),
    Layer.mock(OralCategoryReader, { categories: Effect.succeed([]) }),
    Layer.mock(QualificationDirectory, { paths: Effect.succeed([]) }),
  )

const reading = GetManagedOralCategoriesQuery.execute({ actorId: fix.actorId })

describe('reading the oral categories to manage', () => {
  it.effect('returns the categories with the paths they can be assigned to', () =>
    Effect.gen(function* () {
      expect(yield* reading).toEqual({ categories: [], paths: [] })
    }).pipe(Effect.provide(world())),
  )

  it.effect('is refused to staff without the permission', () =>
    Effect.gen(function* () {
      expect((yield* Effect.flip(reading))._tag).toBe('StaffPermissionMissing')
    }).pipe(Effect.provide(world({ refused: true }))),
  )
})
