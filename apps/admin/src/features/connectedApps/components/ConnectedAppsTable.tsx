import type { ConnectedApp } from '@inzpro/api-contracts/modules/connected-apps/responses'
import { descendingSort } from '@inzpro/domain/common/pagination'
import { connectedAppsQueryOptions } from '@inzpro/queries/modules/connected-apps/queries'
import { DataTableDateCell } from '@inzpro/ui/components/data-table/cells'
import { createDataTableColumnHelper } from '@inzpro/ui/components/data-table/columns'
import { DataTable } from '@inzpro/ui/components/data-table/data-table'
import { useDataTable } from '@inzpro/ui/components/data-table/use-data-table'
import { formatDateTime } from '@inzpro/utils/date'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { constVoid } from 'effect/Function'
import {
  actionsColumn,
  DefaultDataTableContent,
  DefaultDataTablePagination,
} from '~admin/components/DefaultDataTable'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'
import { dataTableLabels } from '~admin/utils/data-table-labels'
import { pageSearch } from '~admin/utils/table-search'

import { connectedAppsRequest, connectedAppsRouteApi } from '../utils'
import { DisconnectApp } from './DisconnectApp'

const helper = createDataTableColumnHelper<ConnectedApp>()

const connectedAppColumns = () =>
  helper.columns([
    helper.accessor('name', {
      header: m['connectedApps.name'](),
      enableSorting: false,
      cell: ({ row }) => (
        <span className="font-medium wrap-anywhere">
          {row.original.name ?? m['connectedApps.unnamed']()}
        </span>
      ),
    }),
    helper.accessor('connectedAt', {
      header: m['connectedApps.connectedAt'](),
      enableSorting: false,
      cell: ({ row }) => (
        <DataTableDateCell dateTime={row.original.connectedAt}>
          {formatDateTime(
            row.original.connectedAt,
            { dateStyle: 'medium', timeStyle: 'short' },
            getLocale(),
          )}
        </DataTableDateCell>
      ),
    }),
    helper.display({
      ...actionsColumn,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <DisconnectApp app={row.original} />
        </div>
      ),
    }),
  ])

export const ConnectedAppsTable = () => {
  const { session } = staffRouteApi.useRouteContext()
  const navigate = connectedAppsRouteApi.useNavigate()
  const request = connectedAppsRequest(connectedAppsRouteApi.useSearch())

  const query = useQuery({
    ...connectedAppsQueryOptions(apiHttpClient, session.user.id, request),
    placeholderData: keepPreviousData,
  })

  const table = useDataTable({
    columns: connectedAppColumns(),
    rows: query.data?.data,
    total: query.data?.meta.total,
    getRowId: app => app.clientId,
    sorting: { column: 'connectedAt', direction: descendingSort },
    onSortingChange: constVoid,
    hiddenColumns: [],
    onHiddenColumnsChange: constVoid,
    pagination: { page: request.query.page, pageSize: request.query.limit },
    onPaginationChange: pagination =>
      void navigate({ search: pageSearch(pagination), replace: true }),
  })

  return (
    <DataTable
      table={table}
      labels={dataTableLabels({
        table: m['connectedApps.title'](),
        search: m['content.search'](),
        empty: m['connectedApps.empty'](),
        total: count => m['connectedApps.total']({ count }),
      })}
    >
      <DefaultDataTableContent query={query} />
      {query.data !== undefined && <DefaultDataTablePagination />}
    </DataTable>
  )
}
