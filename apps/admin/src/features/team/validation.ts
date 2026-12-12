import { pageLimitOptions, PageNumber, SortDirection } from '@inzpro/domain/common/pagination'
import { Permission } from '@inzpro/domain/common/permission'
import { TeamRole } from '@inzpro/domain/common/role'
import { maximumTeamSearchLength, TeamSortColumn } from '@inzpro/domain/modules/staff/team'
import { Schema } from 'effect'

const PageSize = Schema.Literals(pageLimitOptions)

const tableSearchFields = {
  page: Schema.optional(PageNumber),
  pageSize: Schema.optional(PageSize),
  sortDirection: Schema.optional(SortDirection),
  hidden: Schema.optional(Schema.String),
}

export const TeamSearch = Schema.Struct({
  ...tableSearchFields,
  sortBy: Schema.optional(TeamSortColumn),
  search: Schema.optional(Schema.String.check(Schema.isMaxLength(maximumTeamSearchLength))),
})

export type TeamSearch = typeof TeamSearch.Type

export const TeamMemberSearch = Schema.Struct(tableSearchFields)

export type TeamMemberSearch = typeof TeamMemberSearch.Type

export const AccessDraft = Schema.Struct({
  role: TeamRole,
  permissions: Schema.Array(Permission),
})

export type AccessDraft = typeof AccessDraft.Type
