import type { CandidatesPage } from '@inzpro/api-contracts/modules/candidates/responses'
import { descendingSort } from '@inzpro/domain/common/pagination'
import { listCandidatesQueryOptions } from '@inzpro/queries/modules/candidates/queries'
import { createDataTableColumnHelper } from '@inzpro/ui/components/data-table/columns'
import { DataTable, DataTableToolbar } from '@inzpro/ui/components/data-table/data-table'
import { useDataTable } from '@inzpro/ui/components/data-table/use-data-table'
import { DataTableViewOptions } from '@inzpro/ui/components/data-table/view-options'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { useState } from 'react'
import {
  actionsColumn,
  TableDetailsLink,
  DefaultDataTableContent,
  DefaultDataTablePagination,
} from '~admin/components/DefaultDataTable'
import { SearchSnippet } from '~admin/features/content/components/SearchSnippet'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { dataTableLabels } from '~admin/utils/data-table-labels'
import { formatHiddenColumns, parseHiddenColumns } from '~admin/utils/hidden-columns'
import { pageSearch } from '~admin/utils/table-search'

import { queueRoute, queueRequest } from '../utils'
import type { CandidateSearch } from '../validation'
import { CandidateBadge } from './CandidateBadge'
import { CandidateFilters } from './CandidateFilters'
import { CandidateSearchInput } from './CandidateSearchInput'

const hideableColumns = ['kind', 'status', 'label', 'origin']
const helper = createDataTableColumnHelper<(typeof CandidatesPage.Type.data)[number]>()

const candidateColumns = () =>
  helper.columns([
    helper.accessor('question', {
      header: m['candidates.question'](),
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <>
          <Link
            className="line-clamp-2 max-w-lg min-w-44 font-medium wrap-anywhere whitespace-normal hover:underline"
            to="/candidates/$id"
            params={{ id: row.original.id }}
          >
            {row.original.question.replace(/!\[[^\]]*\]\(asset:[^)]+\)/g, '').trim() ||
              m['candidates.question']()}
          </Link>
          <SearchSnippet match={row.original} />
        </>
      ),
    }),
    helper.accessor('kind', {
      header: m['candidates.kind'](),
      enableSorting: false,
      cell: ({ row }) => m[`candidates.${row.original.kind}`](),
    }),
    helper.accessor('status', {
      header: m['candidates.status'](),
      enableSorting: false,
      cell: ({ row }) => <CandidateBadge status={row.original.status} />,
    }),
    helper.accessor('label', {
      header: m['candidates.batch'](),
      enableSorting: false,
      cell: ({ row }) => (
        <span className="block max-w-56 wrap-anywhere whitespace-normal">{row.original.label}</span>
      ),
    }),
    helper.accessor('origin', {
      header: m['candidates.origin'](),
      enableSorting: false,
      cell: ({ row }) => m[`candidates.${row.original.origin}`](),
    }),
    helper.display({
      ...actionsColumn,
      cell: ({ row }) => (
        <TableDetailsLink
          link={
            <Link
              to="/candidates/$id"
              params={{ id: row.original.id }}
            />
          }
        />
      ),
    }),
  ])

export const CandidatesTable = () => {
  const { session } = staffRouteApi.useRouteContext()
  const search = queueRoute.useSearch()
  const navigate = queueRoute.useNavigate()
  const request = queueRequest(search)
  const { page, limit } = request.query
  const [columns] = useState(candidateColumns)

  const query = useQuery({
    ...listCandidatesQueryOptions(apiHttpClient, session.user.id, request),
    placeholderData: keepPreviousData,
  })

  const changeSearch = (changes: typeof CandidateSearch.Type) =>
    void navigate({ search: previous => ({ ...previous, ...changes }), replace: true })

  const table = useDataTable({
    columns,
    rows: query.data?.data,
    total: query.data?.meta.total,
    getRowId: item => item.id,
    sorting: { column: 'id', direction: descendingSort },
    onSortingChange: constVoid,
    pagination: { page, pageSize: limit },
    onPaginationChange: pagination => changeSearch(pageSearch(pagination)),
    hiddenColumns: parseHiddenColumns(search.hidden, hideableColumns),
    onHiddenColumnsChange: next => changeSearch({ hidden: formatHiddenColumns(next) }),
  })

  return (
    <DataTable
      table={table}
      labels={dataTableLabels({
        table: m['candidates.title'](),
        search: m['content.search'](),
        empty: m['candidates.empty'](),
        total: count => m['candidates.total']({ count }),
      })}
    >
      <DataTableToolbar>
        <CandidateSearchInput />
        <CandidateFilters />
        <DataTableViewOptions />
      </DataTableToolbar>
      <DefaultDataTableContent query={query} />
      {query.data !== undefined && <DefaultDataTablePagination />}
    </DataTable>
  )
}
