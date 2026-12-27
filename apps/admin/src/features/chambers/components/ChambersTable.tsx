import type { ManagedDistrictChamber } from '@inzpro/api-contracts/modules/admin-chambers/responses'
import { ascendingSort } from '@inzpro/domain/common/pagination'
import { getManagedChambersQueryOptions } from '@inzpro/queries/modules/admin-chambers/queries'
import { createDataTableColumnHelper } from '@inzpro/ui/components/data-table/columns'
import { DataTable } from '@inzpro/ui/components/data-table/data-table'
import { useDataTable } from '@inzpro/ui/components/data-table/use-data-table'
import { formatNumber } from '@inzpro/utils/number'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import {
  actionsColumn,
  DefaultDataTableContent,
  DefaultDataTablePagination,
  TableDetailsLink,
} from '~admin/components/DefaultDataTable'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'
import { dataTableLabels } from '~admin/utils/data-table-labels'
import { clientPage, pageQuery, pageSearch } from '~admin/utils/table-search'

import { chambersRouteApi } from '../utils'
import { PublicationBadge } from './PublicationBadge'

const helper = createDataTableColumnHelper<ManagedDistrictChamber>()

export const ChambersTable = () => {
  const { session } = staffRouteApi.useRouteContext()
  const navigate = chambersRouteApi.useNavigate()
  const query = pageQuery(chambersRouteApi.useSearch())

  const result = useQuery({
    ...getManagedChambersQueryOptions(apiHttpClient, session.user.id),
    select: chambers => ({
      ...clientPage(chambers.districtChambers, query),
      generalChambers: chambers.generalChambers,
    }),
  })

  const columns = helper.columns([
    helper.accessor('name', {
      header: m['chambers.name'](),
      enableSorting: false,
      cell: ({ row }) => (
        <Link
          to="/chambers/$chamberId"
          params={{ chamberId: row.original.id }}
          className="block min-w-48 font-medium wrap-anywhere whitespace-normal hover:underline"
        >
          {row.original.name}
        </Link>
      ),
    }),
    helper.accessor('generalChamberId', {
      header: m['chambers.generalChamber'](),
      enableSorting: false,
      cell: ({ row }) =>
        result.data?.generalChambers.find(({ id }) => id === row.original.generalChamberId)
          ?.shortName,
    }),
    helper.accessor('sortOrder', { header: m['chambers.order'](), enableSorting: false }),
    helper.accessor('published', {
      header: m['chambers.status'](),
      enableSorting: false,
      cell: ({ row }) => <PublicationBadge published={row.original.published} />,
    }),
    helper.display({
      ...actionsColumn,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <TableDetailsLink
            link={
              <Link
                to="/chambers/$chamberId"
                params={{ chamberId: row.original.id }}
              />
            }
          />
        </div>
      ),
    }),
  ])

  const table = useDataTable({
    columns,
    rows: result.data?.data,
    total: result.data?.meta.total,
    getRowId: row => row.id,
    sorting: { column: 'sortOrder', direction: ascendingSort },
    onSortingChange: constVoid,
    hiddenColumns: [],
    onHiddenColumnsChange: constVoid,
    pagination: { page: query.page, pageSize: query.limit },
    onPaginationChange: pagination =>
      void navigate({ search: pageSearch(pagination), replace: true }),
  })

  return (
    <DataTable
      table={table}
      labels={dataTableLabels({
        table: m['chambers.title'](),
        search: m['content.search'](),
        empty: m['chambers.empty'](),
        total: count => m['chambers.total']({ count: formatNumber(count, getLocale()) }),
      })}
    >
      <DefaultDataTableContent query={result} />
      {result.data && <DefaultDataTablePagination />}
    </DataTable>
  )
}
