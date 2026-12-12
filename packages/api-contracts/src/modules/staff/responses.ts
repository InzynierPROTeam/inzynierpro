import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Email } from '@inzpro/domain/common/email'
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

export const AccessHistoryActor = Schema.Union([
  Schema.Struct({
    kind: Schema.Literal(accountActor),
    userId: UserId,
    name: Schema.String,
    email: Email,
  }),
  Schema.Struct({ kind: Schema.Literal(bootstrapActor) }),
  Schema.Struct({ kind: Schema.Literal(seedActor) }),
  Schema.Struct({ kind: Schema.Literal(deletedActor) }),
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
