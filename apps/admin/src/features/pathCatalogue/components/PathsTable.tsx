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

import { pathsRouteApi } from '../utils'
import { PathStatus } from './PathStatus'

const helper = createDataTableColumnHelper<PathCatalogue['paths'][number]>()

export const PathsTable = () => {
  const { session } = staffRouteApi.useRouteContext()
  const navigate = pathsRouteApi.useNavigate()
  const query = pageQuery(pathsRouteApi.useSearch())

  const result = useQuery({
    ...getPathCatalogueQueryOptions(apiHttpClient, session.user.id),
    select: catalogue => ({
      ...clientPage(catalogue.paths, query),
      catalogue,
    }),
  })

  const columns = helper.columns([
    helper.accessor('name', {
      header: m['pathCatalogue.name'](),
      enableSorting: false,
      cell: ({ row }) => (
        <Link
          to="/path-catalogue/$pathId"
          params={{ pathId: row.original.id }}
          className="block min-w-48 font-medium wrap-anywhere whitespace-normal hover:underline"
        >
          {row.original.name}
        </Link>
      ),
    }),
    helper.accessor('specializationId', {
      header: m['pathCatalogue.specialization'](),
      enableSorting: false,
      cell: ({ row }) =>
        result.data?.catalogue.specializations.find(
          ({ id }) => id === row.original.specializationId,
        )?.name,
    }),
    helper.accessor('qualificationKindId', {
      header: m['pathCatalogue.kind'](),
      enableSorting: false,
      cell: ({ row }) =>
        result.data?.catalogue.kinds.find(({ id }) => id === row.original.qualificationKindId)
          ?.name,
    }),
    helper.accessor('qualificationScopeId', {
      header: m['pathCatalogue.scope'](),
      enableSorting: false,
      cell: ({ row }) =>
        result.data?.catalogue.scopes.find(({ id }) => id === row.original.qualificationScopeId)
          ?.name,
    }),
    helper.accessor('assignmentCount', {
      header: m['pathCatalogue.assignmentsColumn'](),
      enableSorting: false,
    }),
    helper.accessor('published', {
      header: m['pathCatalogue.status'](),
      enableSorting: false,
      cell: ({ row }) => <PathStatus published={row.original.published} />,
    }),
    helper.display({
      ...actionsColumn,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <TableDetailsLink
            link={
              <Link
                to="/path-catalogue/$pathId"
                params={{ pathId: row.original.id }}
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
        table: m['pathCatalogue.title'](),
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
