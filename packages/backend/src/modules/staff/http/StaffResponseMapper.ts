import type {
  AccessHistoryEntry as AccessHistoryEntryResponse,
  StaffActivityEntry as StaffActivityEntryResponse,
  TeamMember as TeamMemberResponse,
} from '@inzpro/api-contracts/modules/staff/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'

import type { AccessHistoryEntry, StaffActivityEntry, TeamMember } from '../domain/TeamMember.js'

export const toResponse = (member: TeamMember): TeamMemberResponse => ({
  ...member,
  image: Option.getOrNull(member.image),
})

export const toAccessHistoryResponse = (entry: AccessHistoryEntry): AccessHistoryEntryResponse => ({
  ...entry,
  changedAt: dateTimeUtcToUtcIsoDateTime(entry.changedAt),
})

export const toActivityResponse = (entry: StaffActivityEntry): StaffActivityEntryResponse => ({
  ...entry,
  targetId: Option.getOrNull(entry.targetId),
  occurredAt: dateTimeUtcToUtcIsoDateTime(entry.occurredAt),
})
