import type { KnowledgeCheckSummary } from '@inzpro/api-contracts/modules/knowledge-check-content/responses'
import { descendingSort } from '@inzpro/domain/common/pagination'
import { listKnowledgeChecksQueryOptions } from '@inzpro/queries/modules/knowledge-check-content/queries'
import { Badge } from '@inzpro/ui/components/badge'
import { createDataTableColumnHelper } from '@inzpro/ui/components/data-table/columns'
import { DataTable, DataTableToolbar } from '@inzpro/ui/components/data-table/data-table'
import { useDataTable } from '@inzpro/ui/components/data-table/use-data-table'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { useState } from 'react'
import {
  actionsColumn,
  DefaultDataTableContent,
  DefaultDataTablePagination,
  TableDetailsLink,
} from '~admin/components/DefaultDataTable'
import { CatalogueSearchInput } from '~admin/features/content/components/CatalogueSearchInput'
import {
  DraftBadge,
  QuestionStateBadges,
} from '~admin/features/content/components/QuestionStateBadges'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { dataTableLabels } from '~admin/utils/data-table-labels'
import { formatTime } from '~admin/utils/format-time'
import { pageSearch } from '~admin/utils/table-search'

import { knowledgeCheckFormatNames } from '../../utils/labels'
import { knowledgeCheckCatalogueRequest } from '../../utils/requests'
import { knowledgeChecksRoute } from '../../utils/routes'

const helper = createDataTableColumnHelper<KnowledgeCheckSummary>()

const checkColumns = () =>
  helper.columns([
    helper.accessor('prompt', {
      header: m['knowledgeCheckContent.prompt'](),
      enableSorting: false,
      cell: ({ row }) => (
        <Link
          to="/content/oral-questions/$questionId"
          params={{ questionId: row.original.questionId }}
          className="line-clamp-2 min-w-48 font-medium [overflow-wrap:anywhere] underline-offset-4 hover:underline"
        >
          {row.original.prompt}
        </Link>
      ),
    }),
    helper.accessor('categoryName', { header: m['oralContent.category'](), enableSorting: false }),
    helper.accessor('format', {
      header: m['knowledgeCheckContent.format'](),
      enableSorting: false,
      cell: ({ row }) => (
        <span className="whitespace-nowrap">
          {knowledgeCheckFormatNames[row.original.format]()}
        </span>
      ),
    }),
    helper.accessor('state', {
      header: m['content.state'](),
      enableSorting: false,
      cell: ({ row }) => (
        <QuestionStateBadges state={row.original.state}>
          {row.original.hasDraft && <DraftBadge />}
          {row.original.toReapprove && (
            <Badge variant="secondary">{m['knowledgeCheckContent.toReapprove']()}</Badge>
          )}
        </QuestionStateBadges>
      ),
    }),
    helper.accessor('openWorkItemCount', {
      header: m['content.openWorkItems'](),
      enableSorting: false,
    }),
    helper.accessor('updatedAt', {
      header: m['content.updatedAt'](),
      enableSorting: false,
      cell: ({ row }) => (
        <span className="whitespace-nowrap">{formatTime(row.original.updatedAt)}</span>
      ),
    }),
    helper.display({
      ...actionsColumn,
      cell: ({ row }) => (
        <TableDetailsLink
          link={
            <Link
              to="/content/oral-questions/$questionId"
              params={{ questionId: row.original.questionId }}
            />
          }
        />
      ),
    }),
  ])

export const KnowledgeChecksTable = () => {
  const { session } = staffRouteApi.useRouteContext()
  const search = knowledgeChecksRoute.useSearch()
  const navigate = knowledgeChecksRoute.useNavigate()
  const request = knowledgeCheckCatalogueRequest(search)
  const [columns] = useState(checkColumns)

  const searchFor = (value: string | undefined) =>
    void navigate({
      search: previous => ({ ...previous, search: value, page: undefined }),
      replace: true,
    })

  const query = useQuery({
    ...listKnowledgeChecksQueryOptions(apiHttpClient, session.user.id, request),
    placeholderData: keepPreviousData,
  })

  const table = useDataTable({
    columns,
    rows: query.data?.data,
    total: query.data?.meta.total,
    getRowId: check => check.checkId,
    pagination: { page: request.query.page, pageSize: request.query.limit },
    onPaginationChange: pagination =>
      void navigate({
        search: previous => ({ ...previous, ...pageSearch(pagination) }),
        replace: true,
      }),
    sorting: { column: '', direction: descendingSort },
    onSortingChange: constVoid,
    hiddenColumns: [],
    onHiddenColumnsChange: constVoid,
  })

  return (
    <DataTable
      table={table}
      labels={dataTableLabels({
        table: m['knowledgeCheckContent.title'](),
        search: m['knowledgeCheckContent.search'](),
        empty: m['knowledgeCheckContent.none'](),
        total: count => m['knowledgeCheckContent.total']({ count }),
      })}
    >
      <DataTableToolbar>
        <CatalogueSearchInput
          search={search.search ?? ''}
          onSearch={searchFor}
        />
      </DataTableToolbar>
      <DefaultDataTableContent query={query} />
      {query.data !== undefined && <DefaultDataTablePagination />}
    </DataTable>
  )
}
