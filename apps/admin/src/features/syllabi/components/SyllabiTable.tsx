import type { SyllabusEdition } from '@inzpro/api-contracts/modules/syllabi/responses'
import { descendingSort } from '@inzpro/domain/common/pagination'
import {
  getSyllabusOptionsQueryOptions,
  listSyllabusEditionsQueryOptions,
} from '@inzpro/queries/modules/admin-syllabi/queries'
import { createDataTableColumnHelper } from '@inzpro/ui/components/data-table/columns'
import { DataTable } from '@inzpro/ui/components/data-table/data-table'
import { useDataTable } from '@inzpro/ui/components/data-table/use-data-table'
import { formatDate } from '@inzpro/utils/date'
import { formatNumber } from '@inzpro/utils/number'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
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
import { pageSearch } from '~admin/utils/table-search'

import { seriesLabel, syllabiPage, syllabiRouteApi } from '../utils'

const helper = createDataTableColumnHelper<SyllabusEdition>()

export const SyllabiTable = () => {
  const { session } = staffRouteApi.useRouteContext()
  const navigate = syllabiRouteApi.useNavigate()
  const query = syllabiPage(syllabiRouteApi.useSearch())
  const options = useQuery(getSyllabusOptionsQueryOptions(apiHttpClient, session.user.id))

  const columns = helper.columns([
    helper.accessor('number', {
      header: m['syllabi.number'](),
      enableSorting: false,
      cell: ({ row }) => (
        <Link
          className="font-medium wrap-anywhere hover:underline"
          to="/syllabi/$editionId"
          params={{ editionId: row.original.id }}
        >
          {row.original.number}
        </Link>
      ),
    }),
    helper.accessor('seriesId', {
      header: m['syllabi.series'](),
      enableSorting: false,
      cell: ({ row }) => {
        const series = options.data?.series.find(item => item.id === row.original.seriesId)

        return series && options.data ? seriesLabel(series, options.data) : null
      },
    }),
    helper.accessor('publishedOn', {
      header: m['syllabi.publishedOn'](),
      enableSorting: false,
      cell: ({ row }) => formatDate(row.original.publishedOn, undefined, getLocale()),
    }),
    helper.accessor('stateDate', {
      header: m['syllabi.stateDate'](),
      enableSorting: false,
      cell: ({ row }) => formatDate(row.original.stateDate, undefined, getLocale()),
    }),
    helper.display({
      ...actionsColumn,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <TableDetailsLink
            link={
              <Link
                to="/syllabi/$editionId"
                params={{ editionId: row.original.id }}
              />
            }
          />
        </div>
      ),
    }),
  ])

  const result = useQuery({
    ...listSyllabusEditionsQueryOptions(apiHttpClient, session.user.id, { query }),
    placeholderData: keepPreviousData,
  })

  const table = useDataTable({
    columns,
    rows: result.data?.data,
    total: result.data?.meta.total,
    getRowId: row => row.id,
    sorting: { column: 'publishedOn', direction: descendingSort },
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
        table: m['syllabi.title'](),
        search: m['content.search'](),
        empty: m['syllabi.empty'](),
        total: count => m['syllabi.total']({ count: formatNumber(count, getLocale()) }),
      })}
    >
      <DefaultDataTableContent query={result} />
      {result.data && <DefaultDataTablePagination />}
    </DataTable>
  )
}
