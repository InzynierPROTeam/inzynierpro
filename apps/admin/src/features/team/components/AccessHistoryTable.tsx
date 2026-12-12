import type {
  AccessHistoryActor,
  AccessHistoryEntry,
} from '@inzpro/api-contracts/modules/staff/responses'
import { teamManagePermission } from '@inzpro/domain/common/permission'
import { adminRole, staffRole } from '@inzpro/domain/common/role'
import {
  accessAdded,
  accountActor,
  bootstrapActor,
  deletedActor,
  seedActor,
  type StaffAccessItem,
} from '@inzpro/domain/modules/staff/staff-access-change'
import { accessChangedAtColumn } from '@inzpro/domain/modules/staff/team'
import { accessHistoryQueryOptions } from '@inzpro/queries/modules/staff/queries'
import { DataTableDateCell } from '@inzpro/ui/components/data-table/cells'
import { createDataTableColumnHelper } from '@inzpro/ui/components/data-table/columns'
import { DataTable, DataTableToolbar } from '@inzpro/ui/components/data-table/data-table'
import { useDataTable } from '@inzpro/ui/components/data-table/use-data-table'
import { DataTableViewOptions } from '@inzpro/ui/components/data-table/view-options'
import { formatDateTime } from '@inzpro/utils/date'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Match } from 'effect'
import {
  DefaultDataTableContent,
  DefaultDataTablePagination,
} from '~admin/components/DefaultDataTable'
import { permissionNames, roleNames, staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'
import { dataTableLabels } from '~admin/utils/data-table-labels'
import { formatHiddenColumns, parseHiddenColumns } from '~admin/utils/hidden-columns'

import { accessHistoryRequest, memberName, pageSearch, teamMemberRouteApi } from '../utils'
import type { TeamMemberSearch } from '../validation'

const hideableColumns = ['change', 'item', 'actor']

const roleItem = (role: () => string) => () => m['accessHistory.roleItem']({ role: role() })

const itemNames = {
  [staffRole]: roleItem(roleNames[staffRole]),
  [adminRole]: roleItem(roleNames[adminRole]),
  [teamManagePermission]: permissionNames[teamManagePermission],
} satisfies Record<StaffAccessItem, () => string>

const actorName = (actor: AccessHistoryActor) =>
  Match.value(actor).pipe(
    Match.when({ kind: accountActor }, memberName),
    Match.when({ kind: bootstrapActor }, () => m['accessHistory.bootstrap']()),
    Match.when({ kind: seedActor }, () => m['accessHistory.seed']()),
    Match.when({ kind: deletedActor }, () => m['accessHistory.deleted']()),
    Match.exhaustive,
  )

const helper = createDataTableColumnHelper<AccessHistoryEntry>()

const historyColumns = () =>
  helper.columns([
    helper.accessor('changedAt', {
      header: m['accessHistory.date'](),
      enableHiding: false,
      cell: ({ row }) => (
        <DataTableDateCell dateTime={row.original.changedAt}>
          {formatDateTime(
            row.original.changedAt,
            { dateStyle: 'medium', timeStyle: 'short' },
            getLocale(),
          )}
        </DataTableDateCell>
      ),
    }),
    helper.accessor('change', {
      header: m['accessHistory.change'](),
      enableSorting: false,
      cell: ({ row }) =>
        row.original.change === accessAdded
          ? m['accessHistory.added']()
          : m['accessHistory.removed'](),
    }),
    helper.accessor('item', {
      header: m['accessHistory.item'](),
      enableSorting: false,
      cell: ({ row }) => itemNames[row.original.item](),
    }),
    helper.accessor('actor', {
      header: m['accessHistory.actor'](),
      enableSorting: false,
      cell: ({ row }) => actorName(row.original.actor),
    }),
  ])

export const AccessHistoryTable = () => {
  const { session } = staffRouteApi.useRouteContext()
  const { userId } = teamMemberRouteApi.useParams()

  const search = teamMemberRouteApi.useSearch()
  const request = accessHistoryRequest(userId, search)
  const { page, limit, sortDirection } = request.query
  const navigate = teamMemberRouteApi.useNavigate()
  const columns = historyColumns()

  const query = useQuery({
    ...accessHistoryQueryOptions(apiHttpClient, session.user.id, request),
    placeholderData: keepPreviousData,
  })

  const changeSearch = (changes: TeamMemberSearch) =>
    void navigate({ search: previous => ({ ...previous, ...changes }), replace: true })

  const table = useDataTable({
    columns,
    rows: query.data?.data,
    total: query.data?.meta.total,
    getRowId: entry => entry.id,
    sorting: { column: accessChangedAtColumn, direction: sortDirection },
    onSortingChange: ({ direction }) => changeSearch({ sortDirection: direction, page: undefined }),
    pagination: { page, pageSize: limit },
    onPaginationChange: pagination => changeSearch(pageSearch(pagination)),
    hiddenColumns: parseHiddenColumns(search.hidden, hideableColumns),
    onHiddenColumnsChange: next => changeSearch({ hidden: formatHiddenColumns(next) }),
  })

  return (
    <DataTable
      table={table}
      labels={dataTableLabels({
        table: m['accessHistory.title'](),
        search: m['team.search'](),
        empty: m['accessHistory.empty'](),
        total: count => m['accessHistory.total']({ count }),
      })}
    >
      <DataTableToolbar>
        <DataTableViewOptions />
      </DataTableToolbar>
      <DefaultDataTableContent query={query} />
      {query.data !== undefined && <DefaultDataTablePagination />}
    </DataTable>
  )
}
