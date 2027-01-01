import type { ManagedOralCategories } from '@inzpro/api-contracts/modules/oral-categories/responses'
import { ascendingSort } from '@inzpro/domain/common/pagination'
import { getManagedOralCategoriesQueryOptions } from '@inzpro/queries/modules/admin-oral-categories/queries'
import { DataTableTextCell } from '@inzpro/ui/components/data-table/cells'
import { createDataTableColumnHelper } from '@inzpro/ui/components/data-table/columns'
import { DataTable } from '@inzpro/ui/components/data-table/data-table'
import { useDataTable } from '@inzpro/ui/components/data-table/use-data-table'
import { formatNumber } from '@inzpro/utils/number'
import { joinWithDivider } from '@inzpro/utils/string'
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

import { categoriesRouteApi } from '../utils'

const helper = createDataTableColumnHelper<ManagedOralCategories['categories'][number]>()

const columns = helper.columns([
  helper.accessor('name', {
    header: m['oralCategories.name'](),
    enableSorting: false,
    cell: ({ row }) => (
      <Link
        to="/oral-categories/$categoryId"
        params={{ categoryId: row.original.id }}
        className="block min-w-48 font-medium wrap-anywhere whitespace-normal hover:underline"
      >
        {row.original.name}
      </Link>
    ),
  }),
  helper.accessor('kind', {
    header: m['oralCategories.kind'](),
    enableSorting: false,
    cell: ({ row }) => (
      <DataTableTextCell>
        {row.original.documentTitle
          ? joinWithDivider([m['oralCategories.document'](), row.original.documentTitle], ' · ')
          : m['oralCategories.topic']()}
      </DataTableTextCell>
    ),
  }),
  helper.accessor('description', {
    header: m['oralCategories.description'](),
    enableSorting: false,
    cell: ({ row }) => <DataTableTextCell>{row.original.description ?? ''}</DataTableTextCell>,
  }),
  helper.accessor('questionCount', {
    header: m['oralCategories.questions'](),
    enableSorting: false,
  }),
  helper.accessor('paths', {
    header: m['oralCategories.paths'](),
    enableSorting: false,
    cell: ({ row }) => row.original.paths.length,
  }),
  helper.display({
    ...actionsColumn,
    cell: ({ row }) => (
      <div className="flex justify-end">
        <TableDetailsLink
          link={
            <Link
              to="/oral-categories/$categoryId"
              params={{ categoryId: row.original.id }}
            />
          }
        />
      </div>
    ),
  }),
])

export const CategoriesTable = () => {
  const { session } = staffRouteApi.useRouteContext()
  const navigate = categoriesRouteApi.useNavigate()
  const query = pageQuery(categoriesRouteApi.useSearch())

  const result = useQuery({
    ...getManagedOralCategoriesQueryOptions(apiHttpClient, session.user.id),
    select: data => clientPage(data.categories, query),
  })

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
        table: m['oralCategories.title'](),
        search: m['content.search'](),
        empty: m['oralCategories.empty'](),
        total: count => m['oralCategories.total']({ count: formatNumber(count, getLocale()) }),
      })}
    >
      <DefaultDataTableContent query={result} />
      {result.data && <DefaultDataTablePagination />}
    </DataTable>
  )
}
