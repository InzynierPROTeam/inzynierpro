import type { UserRole } from '@inzpro/domain/common/role'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type DateTime, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { AccessChangeRecord, PermissionGrant } from '../../domain/AccessChange.js'
import type { StaffActivityRecord } from '../../domain/StaffActivity.js'

export class StaffRepository extends Context.Service<
  StaffRepository,
  {
    readonly lockAccess: Effect.Effect<void, InfrastructureError>
    readonly changeRole: (
      userId: UserId,
      role: UserRole,
    ) => Effect.Effect<void, InfrastructureError>
    readonly addPermission: (
      grant: PermissionGrant,
      createdAt: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
    readonly deletePermission: (grant: PermissionGrant) => Effect.Effect<void, InfrastructureError>
    readonly addAccessChange: (
      change: AccessChangeRecord,
    ) => Effect.Effect<void, InfrastructureError>
    readonly addActivity: (
      activity: StaffActivityRecord,
    ) => Effect.Effect<void, InfrastructureError>
    readonly forgetAccount: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/staff/StaffRepository') {}
