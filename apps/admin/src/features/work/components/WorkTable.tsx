import type { WorkItem } from '@inzpro/api-contracts/modules/work-items/responses'
import { WorkSort, workPriorityUrgent } from '@inzpro/domain/modules/work-items/work-item'
import { listWorkItemsQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import { createDataTableColumnHelper } from '@inzpro/ui/components/data-table/columns'
import { DataTable, DataTableToolbar } from '@inzpro/ui/components/data-table/data-table'
import { useDataTable } from '@inzpro/ui/components/data-table/use-data-table'
import { DataTableViewOptions } from '@inzpro/ui/components/data-table/view-options'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Schema } from 'effect'
import { useState } from 'react'
import { cx } from 'tailwind-variants'
import {
  actionsColumn,
  TableDetailsLink,
  DefaultDataTableContent,
  DefaultDataTablePagination,
} from '~admin/components/DefaultDataTable'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { dataTableLabels } from '~admin/utils/data-table-labels'
import { formatTime } from '~admin/utils/format-time'
import { formatHiddenColumns, parseHiddenColumns } from '~admin/utils/hidden-columns'
import { pageSearch } from '~admin/utils/table-search'

import { workRoute, workRequest, label, QueueSearch, shortId, workItemTitle } from '../utils'
import { QueueFilters } from './QueueFilters'

const hideableColumns = [
  'kind',
  'priority',
  'status',
  'assigneeName',
  'submissionCount',
  'createdAt',
]

const helper = createDataTableColumnHelper<WorkItem>()

const workColumns = () =>
  helper.columns([
    helper.accessor('title', {
      header: m['work.name'](),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => (
        <Link
          className="block max-w-72 min-w-40 font-medium break-words whitespace-normal hover:underline"
          to="/work/$id"
          params={{ id: row.original.id }}
        >
          {workItemTitle(row.original) ?? label(row.original.kind)}
          <span className="text-muted-foreground block text-xs">{shortId(row.original.id)}</span>
        </Link>
      ),
    }),
    helper.accessor('kind', {
      header: m['work.kind'](),
      enableSorting: false,
      cell: ({ row }) => label(row.original.kind),
    }),
    helper.accessor('priority', {
      header: m['work.priority'](),
      cell: ({ row }) => (
        <span
          className={cx(
            row.original.priority === workPriorityUrgent && 'text-destructive font-medium',
          )}
        >
          {label(row.original.priority)}
        </span>
      ),
    }),
    helper.accessor('status', {
      header: m['work.status'](),
      enableSorting: false,
      cell: ({ row }) => (
        <span className="bg-muted rounded-full px-2 py-1 text-xs whitespace-nowrap">
          {label(row.original.status)}
        </span>
      ),
    }),
    helper.accessor('assigneeName', {
      header: m['work.assignee'](),
      enableSorting: false,
      cell: ({ row }) => (
        <>
          {row.original.assigneeName ?? m['work.unassigned']()}
          {row.original.needsReassignment && (
            <span className="text-destructive block">{m['work.lost']()}</span>
          )}
        </>
      ),
    }),
    helper.accessor('submissionCount', { header: m['work.count'](), enableSorting: false }),
    helper.accessor('createdAt', {
      header: m['work.createdAt'](),
      cell: ({ row }) => formatTime(row.original.createdAt),
    }),
    helper.display({
      ...actionsColumn,
      cell: ({ row }) => (
        <TableDetailsLink
          link={
            <Link
              to="/work/$id"
              params={{ id: row.original.id }}
            />
          }
        />
      ),
    }),
  ])

export const WorkTable = () => {
  const { session } = staffRouteApi.useRouteContext()
  const search = workRoute.useSearch()
  const navigate = workRoute.useNavigate()
  const request = workRequest(search)
  const { page, limit, sortBy, sortDirection } = request.query
  const [columns] = useState(workColumns)

  const query = useQuery({
    ...listWorkItemsQueryOptions(apiHttpClient, session.user.id, request),
    placeholderData: keepPreviousData,
  })

  const changeSearch = (changes: QueueSearch) =>
    void navigate({ search: previous => ({ ...previous, ...changes }), replace: true })

  const table = useDataTable({
    columns,
    rows: query.data?.data,
    total: query.data?.meta.total,
    getRowId: item => item.id,
    sorting: { column: sortBy, direction: sortDirection },
    onSortingChange: ({ column, direction }) =>
      changeSearch({
        sortBy: Schema.decodeUnknownSync(WorkSort)(column),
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
        table: m['work.title'](),
        search: m['work.search'](),
        empty: m['work.empty'](),
        total: count => m['work.total']({ count }),
      })}
    >
      <DataTableToolbar>
        <QueueFilters />
        <DataTableViewOptions />
      </DataTableToolbar>
      <DefaultDataTableContent query={query} />
      {query.data !== undefined && <DefaultDataTablePagination />}
    </DataTable>
  )
}
