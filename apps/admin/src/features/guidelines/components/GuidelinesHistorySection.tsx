import type { GuidelinesVersionSummary } from '@inzpro/api-contracts/modules/editorial-guidelines/responses'
import { descendingSort } from '@inzpro/domain/common/pagination'
import { guidelinesVersionsQueryOptions } from '@inzpro/queries/modules/editorial-guidelines/queries'
import { DataTableDateCell } from '@inzpro/ui/components/data-table/cells'
import { createDataTableColumnHelper } from '@inzpro/ui/components/data-table/columns'
import { DataTable } from '@inzpro/ui/components/data-table/data-table'
import { useDataTable } from '@inzpro/ui/components/data-table/use-data-table'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { formatDateTime } from '@inzpro/utils/date'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { constVoid } from 'effect/Function'
import {
  DefaultDataTableContent,
  DefaultDataTablePagination,
} from '~admin/components/DefaultDataTable'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'
import { dataTableLabels } from '~admin/utils/data-table-labels'
import { pageSearch } from '~admin/utils/table-search'

import { guidelinesRouteApi, historyRequest } from '../utils'

const helper = createDataTableColumnHelper<GuidelinesVersionSummary>()

const historyColumns = () =>
  helper.columns([
    helper.accessor('number', {
      header: m['guidelines.number'](),
      enableSorting: false,
    }),
    helper.accessor('changeNote', {
      header: m['guidelines.note'](),
      enableSorting: false,
      cell: ({ row }) => <span className="wrap-anywhere">{row.original.changeNote}</span>,
    }),
    helper.accessor('authorName', {
      header: m['guidelines.author'](),
      enableSorting: false,
      cell: ({ row }) => row.original.authorName ?? m['guidelines.system'](),
    }),
    helper.accessor('createdAt', {
      header: m['guidelines.createdAt'](),
      enableSorting: false,
      cell: ({ row }) => (
        <DataTableDateCell dateTime={row.original.createdAt}>
          {formatDateTime(
            row.original.createdAt,
            { dateStyle: 'medium', timeStyle: 'short' },
            getLocale(),
          )}
        </DataTableDateCell>
      ),
    }),
  ])

export const GuidelinesHistorySection = () => {
  const { session } = staffRouteApi.useRouteContext()
  const navigate = guidelinesRouteApi.useNavigate()
  const request = historyRequest(guidelinesRouteApi.useSearch())

  const query = useQuery({
    ...guidelinesVersionsQueryOptions(apiHttpClient, session.user.id, request),
    placeholderData: keepPreviousData,
  })

  const table = useDataTable({
    columns: historyColumns(),
    rows: query.data?.data,
    total: query.data?.meta.total,
    getRowId: version => String(version.number),
    sorting: { column: 'number', direction: descendingSort },
    onSortingChange: constVoid,
    hiddenColumns: [],
    onHiddenColumnsChange: constVoid,
    pagination: { page: request.query.page, pageSize: request.query.limit },
    onPaginationChange: pagination =>
      void navigate({
        search: previous => ({ ...previous, ...pageSearch(pagination) }),
        replace: true,
        resetScroll: false,
      }),
  })

  return (
    <section className="app-layout-section gap-4">
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle>{m['guidelines.history']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <DataTable
        table={table}
        labels={dataTableLabels({
          table: m['guidelines.history'](),
          search: m['content.search'](),
          empty: m['guidelines.empty'](),
          total: count => m['guidelines.total']({ count }),
        })}
      >
        <DefaultDataTableContent query={query} />
        {query.data !== undefined && <DefaultDataTablePagination />}
      </DataTable>
    </section>
  )
}
