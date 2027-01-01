import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'
import { StaffAccess, StaffPermissionMissing } from '~backend/modules/staff/public.js'

import { GuidelinesReader } from '../ports/GuidelinesReader.js'
import * as ListGuidelinesVersionsQuery from './ListGuidelinesVersionsQuery.js'

const outsider = UserId.make('0190a000-0000-7000-8000-000000000002')

const refusing = Layer.merge(
  Layer.mock(StaffAccess)({
    requireContentAccess: () =>
      Effect.fail(new StaffPermissionMissing({ permission: contentEditPermission })),
  }),
  Layer.mock(GuidelinesReader)({}),
)

describe('ListGuidelinesVersionsQuery', () => {
  it.effect('refuses anyone without a content permission before reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        ListGuidelinesVersionsQuery.execute({ kind: 'general', actorId: outsider, page: {} }),
      )

      expect(failure).toBeInstanceOf(StaffPermissionMissing)
    }).pipe(Effect.provide(refusing)),
  )
})
