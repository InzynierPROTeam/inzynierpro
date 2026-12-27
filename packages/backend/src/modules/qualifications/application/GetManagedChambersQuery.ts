import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { ManagedChamberReader } from './ports/ManagedChamberReader.js'

export const execute = Effect.fn('Qualifications.GetManagedChambersQuery.execute')(function* (
  actorId: UserId,
) {
  const staffAccess = yield* StaffAccess

  yield* staffAccess.require(actorId, chambersManagePermission)

  return yield* Effect.all(
    {
      generalChambers: ManagedChamberReader.use(
        managedChamberReader => managedChamberReader.generalChambers,
      ),
      districtChambers: ManagedChamberReader.use(
        managedChamberReader => managedChamberReader.districtChambers,
      ),
      sessions: ManagedChamberReader.use(managedChamberReader => managedChamberReader.sessions),
    },
    { concurrency: 'unbounded' },
  )
})
