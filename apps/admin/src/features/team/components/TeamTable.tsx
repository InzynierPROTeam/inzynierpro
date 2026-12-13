import type { TeamMember } from '@inzpro/api-contracts/modules/staff/responses'
import { TeamSortColumn } from '@inzpro/domain/modules/staff/team'
import { teamQueryOptions } from '@inzpro/queries/modules/staff/queries'
import { DataTableActionsHeader } from '@inzpro/ui/components/data-table/cells'
import { createDataTableColumnHelper } from '@inzpro/ui/components/data-table/columns'
import { DataTable, DataTableToolbar } from '@inzpro/ui/components/data-table/data-table'
import { useDataTable } from '@inzpro/ui/components/data-table/use-data-table'
import { DataTableViewOptions } from '@inzpro/ui/components/data-table/view-options'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Schema } from 'effect'
import {
  DefaultDataTableContent,
  DefaultDataTablePagination,
} from '~admin/components/DefaultDataTable'
import { PermissionBadges, RoleBadge } from '~admin/features/staff/components/AccessBadges'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { dataTableLabels } from '~admin/utils/data-table-labels'
import { formatHiddenColumns, parseHiddenColumns } from '~admin/utils/hidden-columns'
import { pageSearch } from '~admin/utils/table-search'

import { memberName, teamRequest, teamRouteApi } from '../utils'
import type { TeamSearch } from '../validation'
import { TeamMemberRowMenu } from './TeamMemberRowMenu'
import { TeamSearchInput } from './TeamSearchInput'

const hideableColumns = ['email', 'role', 'permissions']

const helper = createDataTableColumnHelper<TeamMember>()

const teamColumns = () =>
  helper.columns([
    helper.accessor('name', {
      header: m['team.name'](),
      enableHiding: false,
      cell: ({ row }) => (
        <Link
          to="/team/$userId"
          params={{ userId: row.original.userId }}
          className="font-medium whitespace-nowrap underline-offset-4 hover:underline"
        >
          {memberName(row.original)}
        </Link>
      ),
    }),
    helper.accessor('email', { header: m['team.email']() }),
    helper.accessor('role', {
      header: m['team.role'](),
      enableSorting: false,
      cell: ({ row }) => <RoleBadge role={row.original.role} />,
    }),
    helper.accessor('permissions', {
      header: m['team.permissions'](),
      enableSorting: false,
      cell: ({ row }) => (
        <PermissionBadges
          role={row.original.role}
          permissions={row.original.permissions}
        />
      ),
    }),
    helper.display({
      id: 'actions',
      enableHiding: false,
      header: () => <DataTableActionsHeader />,
      cell: ({ row }) => <TeamMemberRowMenu member={row.original} />,
    }),
  ])

export const TeamTable = () => {
  const { session } = staffRouteApi.useRouteContext()
  const search = teamRouteApi.useSearch()
  const navigate = teamRouteApi.useNavigate()
  const request = teamRequest(search)
  const { page, limit, sortBy, sortDirection } = request.query
  const columns = teamColumns()

  const query = useQuery({
    ...teamQueryOptions(apiHttpClient, session.user.id, request),
    placeholderData: keepPreviousData,
  })

  const changeSearch = (changes: TeamSearch) =>
    void navigate({ search: previous => ({ ...previous, ...changes }), replace: true })

  const table = useDataTable({
    columns,
    rows: query.data?.data,
    total: query.data?.meta.total,
    getRowId: member => member.userId,
    sorting: { column: sortBy, direction: sortDirection },
    onSortingChange: ({ column, direction }) =>
      changeSearch({
        sortBy: Schema.decodeUnknownSync(TeamSortColumn)(column),
        sortDirection: direction,
        page: undefined,
      }),
    pagination: { page, pageSize: limit },
    onPaginationChange: pagination => changeSearch(pageSearch(pagination)),
    hiddenColumns: parseHiddenColumns(search.hidden, hideableColumns),
    onHiddenColumnsChange: next => changeSearch({ hidden: formatHiddenColumns(next) }),
  })

  return (
    <DataTable
      table={table}
      labels={dataTableLabels({
        table: m['team.title'](),
        search: m['team.search'](),
        empty: m['team.empty'](),
        total: count => m['team.total']({ count }),
      })}
    >
      <DataTableToolbar>
        <TeamSearchInput />
        <DataTableViewOptions />
      </DataTableToolbar>
      <DefaultDataTableContent query={query} />
      {query.data !== undefined && <DefaultDataTablePagination />}
    </DataTable>
  )
}
