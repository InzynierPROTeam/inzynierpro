import type { TeamAccess } from '@inzpro/api-contracts/modules/staff/requests'
import type { TeamMember } from '@inzpro/api-contracts/modules/staff/responses'
import {
  ascendingSort,
  defaultPageLimit,
  descendingSort,
  PageLimit,
  pageLimitOptions,
  PageNumber,
} from '@inzpro/domain/common/pagination'
import type { UserAccess } from '@inzpro/domain/common/permission'
import { adminRole, isAdmin, isTeamRole } from '@inzpro/domain/common/role'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { accessChangedAtColumn, teamNameColumn } from '@inzpro/domain/modules/staff/team'
import type { DataTablePageState } from '@inzpro/ui/components/data-table/use-data-table'
import { getRouteApi } from '@tanstack/react-router'
import { m } from '~admin/paraglide/messages.js'

import type { AccessDraft, TeamMemberSearch, TeamSearch } from './validation'

export const teamRouteApi = getRouteApi('/_authenticated/_staff/team/')

export const teamMemberRouteApi = getRouteApi('/_authenticated/_staff/team/$userId')

export const memberName = (member: { readonly name: string }) =>
  member.name === '' ? m['team.unnamed']() : member.name

export const memberActionsLabel = (member: { readonly name: string }) =>
  m['team.actionsOf']({ name: memberName(member) })

export const canChangeMember = (viewer: UserAccess, member: TeamMember) =>
  isTeamRole(member.role) && (isAdmin(viewer) || !isAdmin(member))

export const toTeamAccess = ({ role, permissions }: AccessDraft): TeamAccess =>
  role === adminRole ? { role } : { role, permissions }

export const pageSearch = ({ page, pageSize }: DataTablePageState) => ({
  page: PageNumber.make(page),
  pageSize: pageLimitOptions.find(option => option === pageSize),
})

export const teamRequest = ({
  page = PageNumber.make(1),
  pageSize = defaultPageLimit,
  sortBy = teamNameColumn,
  sortDirection = ascendingSort,
  search,
}: TeamSearch) => ({
  query: {
    page,
    limit: PageLimit.make(pageSize),
    sortBy,
    sortDirection,
    search: search === '' ? undefined : search,
  },
})

export const accessHistoryRequest = (
  userId: UserId,
  {
    page = PageNumber.make(1),
    pageSize = defaultPageLimit,
    sortDirection = descendingSort,
  }: TeamMemberSearch,
) => ({
  params: { userId },
  query: {
    page,
    limit: PageLimit.make(pageSize),
    sortBy: accessChangedAtColumn,
    sortDirection,
  },
})
