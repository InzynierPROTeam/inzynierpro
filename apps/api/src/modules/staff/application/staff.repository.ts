import type { UserRole } from '@inzpro/domain/common/role'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type DateTime, type Effect } from 'effect'

import type {
  AccessChangeRecord,
  PermissionGrant,
  StaffActivityRecord,
} from '../domain/staff.model.js'
import type { StaffWriteError } from './errors.js'

export class StaffRepository extends Context.Service<
  StaffRepository,
  {
    readonly lockStaffManagement: Effect.Effect<void, StaffWriteError>
    readonly addActivity: (activity: StaffActivityRecord) => Effect.Effect<void, StaffWriteError>
    readonly changeRole: (userId: UserId, role: UserRole) => Effect.Effect<void, StaffWriteError>
    readonly addPermission: (
      grant: PermissionGrant,
      createdAt: DateTime.Utc,
    ) => Effect.Effect<void, StaffWriteError>
    readonly deletePermission: (grant: PermissionGrant) => Effect.Effect<void, StaffWriteError>
    readonly addAccessChange: (change: AccessChangeRecord) => Effect.Effect<void, StaffWriteError>
    readonly removeAccount: (userId: UserId) => Effect.Effect<void, StaffWriteError>
  }
>()('api/modules/staff/StaffRepository') {}
