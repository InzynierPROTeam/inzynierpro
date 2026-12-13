import { type UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type DateTime, type Effect } from 'effect'

import type { AccessActor, AccessChange, StaffActivity } from '../domain/staff.model.js'
import type { StaffWriteError } from './errors.js'

export type StaffAccessSave = {
  readonly userId: UserId
  readonly access: UserAccess
  readonly changes: ReadonlyArray<AccessChange>
  readonly actor: AccessActor
  readonly changedAt: DateTime.Utc
}

export class StaffRepository extends Context.Service<
  StaffRepository,
  {
    readonly lockStaffManagement: Effect.Effect<void, StaffWriteError>
    readonly recordActivity: (activity: StaffActivity) => Effect.Effect<void, StaffWriteError>
    readonly saveAccess: (save: StaffAccessSave) => Effect.Effect<void, StaffWriteError>
    readonly removeAccount: (userId: UserId) => Effect.Effect<void, StaffWriteError>
  }
>()('api/modules/staff/StaffRepository') {}
