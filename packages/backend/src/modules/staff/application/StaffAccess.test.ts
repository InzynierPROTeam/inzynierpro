import { describe, expect, it } from '@effect/vitest'
import {
  contentEditPermission,
  noTeamAccess,
  teamManagePermission,
} from '@inzpro/domain/common/permission'
import { Effect } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { StaffPermissionMissing } from '../domain/StaffErrors.js'
import * as StaffPorts from '../testing/StaffPorts.js'
import { StaffAccess } from './StaffAccess.js'

describe('StaffAccess', () => {
  it.effect('reads the access of an account and gives none to one that is gone', () =>
    Effect.gen(function* () {
      const staffAccess = yield* StaffAccess

      expect(yield* staffAccess.accessOf(StaffPorts.manager)).toEqual(StaffPorts.managerAccess)
      expect(yield* staffAccess.accessOf(StaffPorts.gone)).toEqual(noTeamAccess)
    }).pipe(Effect.provide(StaffPorts.staffServices(makeJournal()))),
  )

  it.effect('requires a permission or access to content', () =>
    Effect.gen(function* () {
      const staffAccess = yield* StaffAccess

      yield* staffAccess.require(StaffPorts.manager, teamManagePermission)
      yield* staffAccess.requireContentAccess(StaffPorts.member)

      expect(
        yield* Effect.flip(staffAccess.require(StaffPorts.member, teamManagePermission)),
      ).toEqual(new StaffPermissionMissing({ permission: teamManagePermission }))
      expect(yield* Effect.flip(staffAccess.requireContentAccess(StaffPorts.manager))).toEqual(
        new StaffPermissionMissing({ permission: contentEditPermission }),
      )
    }).pipe(Effect.provide(StaffPorts.staffServices(makeJournal()))),
  )
})
