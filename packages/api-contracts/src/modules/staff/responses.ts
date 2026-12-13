import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Email } from '@inzpro/domain/common/email'
import { Uuid } from '@inzpro/domain/common/id'
import { Permission } from '@inzpro/domain/common/permission'
import { UserRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  AccessChangeKind,
  accountActor,
  bootstrapActor,
  deletedActor,
  seedActor,
  StaffAccessChangeId,
  StaffAccessItem,
} from '@inzpro/domain/modules/staff/staff-access-change'
import { StaffActivityId, StaffOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Schema } from 'effect'
import { OffsetPaginatedResponse } from '~api-contracts/utils/pagination.js'

export const BootstrapStaffResponse = Schema.Struct({
  userId: UserId,
})

export type BootstrapStaffResponse = typeof BootstrapStaffResponse.Type

export const TeamMember = Schema.Struct({
  userId: UserId,
  name: Schema.String,
  email: Email,
  image: Schema.NullOr(Schema.String),
  role: UserRole,
  permissions: Schema.Array(Permission),
})

export type TeamMember = typeof TeamMember.Type

export const TeamResponse = OffsetPaginatedResponse(TeamMember)

export type TeamResponse = typeof TeamResponse.Type

const StaffActivityActor = Schema.Union([
  Schema.Struct({
    kind: Schema.Literal(accountActor),
    userId: UserId,
    name: Schema.String,
    email: Email,
  }),
  Schema.Struct({ kind: Schema.Literal(bootstrapActor) }),
  Schema.Struct({ kind: Schema.Literal(deletedActor) }),
])

export const AccessHistoryActor = Schema.Union([
  StaffActivityActor,
  Schema.Struct({ kind: Schema.Literal(seedActor) }),
])

export type AccessHistoryActor = typeof AccessHistoryActor.Type

export const AccessHistoryEntry = Schema.Struct({
  id: StaffAccessChangeId,
  item: StaffAccessItem,
  change: AccessChangeKind,
  actor: AccessHistoryActor,
  changedAt: UtcIsoDateTime,
})

export type AccessHistoryEntry = typeof AccessHistoryEntry.Type

export const AccessHistoryResponse = OffsetPaginatedResponse(AccessHistoryEntry)

export type AccessHistoryResponse = typeof AccessHistoryResponse.Type

export const StaffActivityEntry = Schema.Struct({
  id: StaffActivityId,
  actor: StaffActivityActor,
  operation: StaffOperation,
  targetId: Schema.NullOr(Uuid),
  occurredAt: UtcIsoDateTime,
})

export type StaffActivityEntry = typeof StaffActivityEntry.Type

export const StaffActivityResponse = OffsetPaginatedResponse(StaffActivityEntry)
