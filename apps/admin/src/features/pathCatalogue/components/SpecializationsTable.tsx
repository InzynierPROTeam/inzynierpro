import type { PathCatalogue } from '@inzpro/api-contracts/modules/path-catalogue/responses'
import { ascendingSort } from '@inzpro/domain/common/pagination'
import { getPathCatalogueQueryOptions } from '@inzpro/queries/modules/admin-path-catalogue/queries'
import { DataTableTextCell } from '@inzpro/ui/components/data-table/cells'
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

import { specializationsRouteApi } from '../utils'

const helper = createDataTableColumnHelper<PathCatalogue['specializations'][number]>()

export const SpecializationsTable = () => {
  const { session } = staffRouteApi.useRouteContext()
  const navigate = specializationsRouteApi.useNavigate()
  const query = pageQuery(specializationsRouteApi.useSearch())

  const result = useQuery({
    ...getPathCatalogueQueryOptions(apiHttpClient, session.user.id),
    select: catalogue => ({
      ...clientPage(catalogue.specializations, query),
      catalogue,
    }),
  })

  const columns = helper.columns([
    helper.accessor('name', {
      header: m['pathCatalogue.name'](),
      enableSorting: false,
      cell: ({ row }) => (
        <Link
          to="/specializations/$specializationId"
          params={{ specializationId: row.original.id }}
          className="block min-w-48 font-medium wrap-anywhere whitespace-normal hover:underline"
        >
          {row.original.name}
        </Link>
      ),
    }),
    helper.accessor('code', {
      header: m['pathCatalogue.code'](),
      enableSorting: false,
    }),
    helper.accessor('generalChamberId', {
      header: m['pathCatalogue.chamber'](),
      enableSorting: false,
      cell: ({ row }) =>
        result.data?.catalogue.chambers.find(({ id }) => id === row.original.generalChamberId)
          ?.shortName,
    }),
    helper.accessor('description', {
      header: m['pathCatalogue.description'](),
      enableSorting: false,
      cell: ({ row }) => <DataTableTextCell>{row.original.description ?? ''}</DataTableTextCell>,
    }),
    helper.display({
      ...actionsColumn,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <TableDetailsLink
            link={
              <Link
                to="/specializations/$specializationId"
                params={{ specializationId: row.original.id }}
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
    sorting: { column: 'name', direction: ascendingSort },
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
        table: m['pathCatalogue.specializations'](),
        search: m['content.search'](),
        empty: m['pathCatalogue.empty'](),
        total: count => m['pathCatalogue.total']({ count: formatNumber(count, getLocale()) }),
      })}
    >
      <DefaultDataTableContent query={result} />
      {result.data && <DefaultDataTablePagination />}
    </DataTable>
  )
}
