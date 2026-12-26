import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import { Permission } from '@inzpro/domain/common/permission'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  AccessChangeKind,
  accountActor,
  bootstrapActor,
  StaffAccessChangeId,
  StaffAccessItem,
  StoredAccessActor,
} from '@inzpro/domain/modules/staff/staff-access-change'
import { StaffActivityId, StaffOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import * as Table from '~backend/runtime/database/Table.js'

class StaffPermissionsRow extends Model.Class<StaffPermissionsRow>(
  'backend/database/StaffPermissionsRow',
)({
  userId: UserId,
  permission: Permission,
  createdAt: DateTimeUtc,
}) {}

class StaffActivityRow extends Model.Class<StaffActivityRow>('backend/database/StaffActivityRow')({
  id: Model.GeneratedByDb(StaffActivityId),
  actorKind: Schema.Literals([accountActor, bootstrapActor]),
  actorUserId: Model.FieldOption(UserId),
  operation: StaffOperation,
  targetUserId: Model.FieldOption(UserId),
  resourceId: Model.FieldOption(Uuid),
  occurredAt: DateTimeUtc,
}) {}

class StaffAccessChangesRow extends Model.Class<StaffAccessChangesRow>(
  'backend/database/StaffAccessChangesRow',
)({
  id: Model.GeneratedByDb(StaffAccessChangeId),
  actorKind: StoredAccessActor,
  actorUserId: Model.FieldOption(UserId),
  targetUserId: Model.FieldOption(UserId),
  item: StaffAccessItem,
  change: AccessChangeKind,
  changedAt: DateTimeUtc,
}) {}

export const staffPermissions = Table.make('staff_permissions', StaffPermissionsRow)

export const staffActivity = Table.make('staff_activity', StaffActivityRow)

export const staffAccessChanges = Table.make('staff_access_changes', StaffAccessChangesRow)
