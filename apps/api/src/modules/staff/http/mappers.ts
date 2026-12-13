import type { TeamAccess } from '@inzpro/api-contracts/modules/staff/requests'
import type {
  AccessHistoryEntry as AccessHistoryEntryDto,
  StaffActivityEntry as StaffActivityEntryDto,
  TeamMember as TeamMemberDto,
} from '@inzpro/api-contracts/modules/staff/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { type UserAccess } from '@inzpro/domain/common/permission'
import { adminRole } from '@inzpro/domain/common/role'
import { Option } from 'effect'

import type { AccessHistoryEntry, StaffActivityEntry, TeamMember } from '../domain/staff.model.js'

export const toStaffAccess = (access: TeamAccess): UserAccess =>
  access.role === adminRole ? { role: access.role, permissions: [] } : access

export const toTeamMemberDto = (member: TeamMember): TeamMemberDto => ({
  ...member,
  image: Option.getOrNull(member.image),
})

export const toAccessHistoryEntryDto = (entry: AccessHistoryEntry): AccessHistoryEntryDto => ({
  ...entry,
  changedAt: dateTimeUtcToUtcIsoDateTime(entry.changedAt),
})

export const toStaffActivityEntryDto = (entry: StaffActivityEntry): StaffActivityEntryDto => ({
  ...entry,
  targetId: Option.getOrNull(entry.targetId),
  occurredAt: dateTimeUtcToUtcIsoDateTime(entry.occurredAt),
})
