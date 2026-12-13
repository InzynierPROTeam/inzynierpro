import { Email } from '@inzpro/domain/common/email'
import { Permission } from '@inzpro/domain/common/permission'
import { adminRole, staffRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { activitySortColumns } from '@inzpro/domain/modules/staff/staff-activity'
import {
  accessHistorySortColumns,
  maximumTeamSearchLength,
  teamSortColumns,
} from '@inzpro/domain/modules/staff/team'
import { Schema } from 'effect'
import { OffsetPagination, offsetSort } from '~api-contracts/utils/pagination.js'

export const BootstrapStaffPayload = Schema.Struct({
  email: Email,
})

export type BootstrapStaffPayload = typeof BootstrapStaffPayload.Type

export const TeamQuery = Schema.Struct({
  ...OffsetPagination.fields,
  ...offsetSort(teamSortColumns).fields,
  search: Schema.optional(Schema.String.check(Schema.isMaxLength(maximumTeamSearchLength))),
})

export type TeamQuery = typeof TeamQuery.Type

export const TeamMemberParams = Schema.Struct({
  userId: UserId,
})

export type TeamMemberParams = typeof TeamMemberParams.Type

export const TeamAccess = Schema.Union([
  Schema.Struct({
    role: Schema.Literal(staffRole),
    permissions: Schema.Array(Permission),
  }),
  Schema.Struct({ role: Schema.Literal(adminRole) }),
])

export type TeamAccess = typeof TeamAccess.Type

export const AddTeamMemberPayload = Schema.Struct({
  email: Email,
  access: TeamAccess,
})

export type AddTeamMemberPayload = typeof AddTeamMemberPayload.Type

export const ChangeTeamMemberAccessPayload = Schema.Struct({
  access: TeamAccess,
})

export type ChangeTeamMemberAccessPayload = typeof ChangeTeamMemberAccessPayload.Type

export const AccessHistoryQuery = Schema.Struct({
  ...OffsetPagination.fields,
  ...offsetSort(accessHistorySortColumns).fields,
})

export type AccessHistoryQuery = typeof AccessHistoryQuery.Type

export const StaffActivityQuery = Schema.Struct({
  ...OffsetPagination.fields,
  ...offsetSort(activitySortColumns).fields,
  actorId: Schema.optional(UserId),
})
