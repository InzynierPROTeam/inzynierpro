import type { OralQuestionSummary } from '@inzpro/api-contracts/modules/oral-content/responses'
import { descendingSort } from '@inzpro/domain/common/pagination'
import { listOralQuestionsQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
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
  DraftStateBadge,
  QuestionStateBadges,
} from '~admin/features/content/components/QuestionStateBadges'
import { SearchSnippet } from '~admin/features/content/components/SearchSnippet'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { dataTableLabels } from '~admin/utils/data-table-labels'
import { formatTime } from '~admin/utils/format-time'
import { pageSearch } from '~admin/utils/table-search'

import { oralQuestionsRequest } from '../../utils/requests'
import { oralQuestionsRoute } from '../../utils/routes'
import { ReorderOralQuestion } from './ReorderOralQuestion'

const helper = createDataTableColumnHelper<OralQuestionSummary>()

const questionColumns = () =>
  helper.columns([
    helper.accessor('body', {
      header: m['content.body'](),
      enableSorting: false,
      cell: ({ row }) => (
        <>
          <Link
            to="/content/oral-questions/$questionId"
            params={{ questionId: row.original.questionId }}
            className="line-clamp-2 min-w-48 font-medium [overflow-wrap:anywhere] underline-offset-4 hover:underline"
          >
            {row.original.body || m['oralContent.question']()}
          </Link>
          <SearchSnippet match={row.original} />
        </>
      ),
    }),
    helper.accessor('categoryName', { header: m['oralContent.category'](), enableSorting: false }),
    helper.accessor('position', { header: m['oralContent.position'](), enableSorting: false }),
    helper.accessor('state', {
      header: m['content.state'](),
      enableSorting: false,
      cell: ({ row }) => (
        <QuestionStateBadges state={row.original.state}>
          <DraftStateBadge draftState={row.original.draftState} />
        </QuestionStateBadges>
      ),
    }),
    helper.accessor('pathCount', { header: m['content.paths'](), enableSorting: false }),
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
        <div className="flex items-center justify-end gap-1">
          <ReorderOralQuestion question={row.original} />
          <TableDetailsLink
            link={
              <Link
                to="/content/oral-questions/$questionId"
                params={{ questionId: row.original.questionId }}
              />
            }
          />
        </div>
      ),
    }),
  ])

export const OralQuestionsTable = () => {
  const { session } = staffRouteApi.useRouteContext()
  const search = oralQuestionsRoute.useSearch()
  const navigate = oralQuestionsRoute.useNavigate()
  const request = oralQuestionsRequest(search)
  const [columns] = useState(questionColumns)

  const searchFor = (value: string | undefined) =>
    void navigate({
      search: previous => ({ ...previous, search: value, page: undefined }),
      replace: true,
    })

  const query = useQuery({
    ...listOralQuestionsQueryOptions(apiHttpClient, session.user.id, request),
    placeholderData: keepPreviousData,
  })

  const table = useDataTable({
    columns,
    rows: query.data?.data,
    total: query.data?.meta.total,
    getRowId: question => question.questionId,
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
        table: m['oralContent.questions'](),
        search: m['content.search'](),
        empty: m['content.empty'](),
        total: count => m['content.total']({ count }),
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
