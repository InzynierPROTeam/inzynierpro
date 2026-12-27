import type { PathCatalogue } from '@inzpro/api-contracts/modules/path-catalogue/responses'
import { ascendingSort } from '@inzpro/domain/common/pagination'
import { getPathCatalogueQueryOptions } from '@inzpro/queries/modules/admin-path-catalogue/queries'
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

import { scopesRouteApi } from '../utils'

const helper = createDataTableColumnHelper<PathCatalogue['scopes'][number]>()

export const ScopesTable = () => {
  const { session } = staffRouteApi.useRouteContext()
  const navigate = scopesRouteApi.useNavigate()
  const query = pageQuery(scopesRouteApi.useSearch())

  const result = useQuery({
    ...getPathCatalogueQueryOptions(apiHttpClient, session.user.id),
    select: catalogue => ({
      ...clientPage(catalogue.scopes, query),
      catalogue,
    }),
  })

  const columns = helper.columns([
    helper.accessor('name', {
      header: m['pathCatalogue.name'](),
      enableSorting: false,
      cell: ({ row }) => (
        <Link
          to="/qualification-scopes/$scopeId"
          params={{ scopeId: row.original.id }}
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
    helper.display({
      ...actionsColumn,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <TableDetailsLink
            link={
              <Link
                to="/qualification-scopes/$scopeId"
                params={{ scopeId: row.original.id }}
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
        table: m['pathCatalogue.scopes'](),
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
