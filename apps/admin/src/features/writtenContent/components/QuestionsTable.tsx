import type { WrittenQuestionSummary } from '@inzpro/api-contracts/modules/written-content/responses'
import { QuestionSortColumn } from '@inzpro/domain/modules/learning-content/question-draft'
import { listWrittenQuestionsQueryOptions } from '@inzpro/queries/modules/written-content/queries'
import { createDataTableColumnHelper } from '@inzpro/ui/components/data-table/columns'
import { DataTable, DataTableToolbar } from '@inzpro/ui/components/data-table/data-table'
import { useDataTable } from '@inzpro/ui/components/data-table/use-data-table'
import { DataTableViewOptions } from '@inzpro/ui/components/data-table/view-options'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Schema } from 'effect'
import { useState } from 'react'
import {
  actionsColumn,
  TableDetailsLink,
  DefaultDataTableContent,
  DefaultDataTablePagination,
} from '~admin/components/DefaultDataTable'
import {
  DraftStateBadge,
  QuestionStateBadges,
} from '~admin/features/content/components/QuestionStateBadges'
import { SearchSnippet } from '~admin/features/content/components/SearchSnippet'
import { staffRouteApi } from '~admin/features/staff/utils'
import type { WrittenQuestionsSearch } from '~admin/features/writtenContent/validation'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { dataTableLabels } from '~admin/utils/data-table-labels'
import { formatTime } from '~admin/utils/format-time'
import { formatHiddenColumns, parseHiddenColumns } from '~admin/utils/hidden-columns'
import { pageSearch } from '~admin/utils/table-search'

import { questionsRequest } from '../utils/requests'
import { questionsRouteApi } from '../utils/routes'
import { QuestionsSearchInput } from './QuestionsSearchInput'

const hideableColumns = ['document', 'state', 'pathCount', 'openWorkItemCount', 'updatedAt']

const helper = createDataTableColumnHelper<WrittenQuestionSummary>()

const questionColumns = () =>
  helper.columns([
    helper.accessor('body', {
      header: m['content.body'](),
      enableHiding: false,
      cell: ({ row }) => (
        <>
          <Link
            to="/content/written-questions/$questionId"
            params={{ questionId: row.original.questionId }}
            className="line-clamp-2 min-w-56 font-medium [overflow-wrap:anywhere] underline-offset-4 hover:underline"
          >
            {row.original.body}
          </Link>
          <SearchSnippet match={row.original} />
        </>
      ),
    }),
    helper.accessor('documentAbbreviation', {
      id: 'document',
      header: m['content.document'](),
    }),
    helper.accessor('state', {
      header: m['content.state'](),
      enableSorting: false,
      cell: ({ row }) => (
        <QuestionStateBadges state={row.original.state}>
          <DraftStateBadge draftState={row.original.draftState} />
        </QuestionStateBadges>
      ),
    }),
    helper.accessor('pathCount', {
      header: m['content.paths'](),
      enableSorting: false,
    }),
    helper.accessor('openWorkItemCount', {
      header: m['content.openWorkItems'](),
      enableSorting: false,
    }),
    helper.accessor('updatedAt', {
      header: m['content.updatedAt'](),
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
              to="/content/written-questions/$questionId"
              params={{ questionId: row.original.questionId }}
            />
          }
        />
      ),
    }),
  ])

export const QuestionsTable = () => {
  const { session } = staffRouteApi.useRouteContext()
  const search = questionsRouteApi.useSearch()
  const navigate = questionsRouteApi.useNavigate()
  const request = questionsRequest(search)
  const { page, limit, sortBy, sortDirection } = request.query
  const [columns] = useState(questionColumns)

  const query = useQuery({
    ...listWrittenQuestionsQueryOptions(apiHttpClient, session.user.id, request),
    placeholderData: keepPreviousData,
  })

  const changeSearch = (changes: WrittenQuestionsSearch) =>
    void navigate({ search: previous => ({ ...previous, ...changes }), replace: true })

  const table = useDataTable({
    columns,
    rows: query.data?.data,
    total: query.data?.meta.total,
    getRowId: question => question.questionId,
    sorting: { column: sortBy, direction: sortDirection },
    onSortingChange: ({ column, direction }) =>
      changeSearch({
        sortBy: Schema.decodeUnknownSync(QuestionSortColumn)(column),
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
        table: m['writtenContent.questions'](),
        search: m['content.search'](),
        empty: m['content.empty'](),
        total: count => m['content.total']({ count }),
      })}
    >
      <DataTableToolbar>
        <QuestionsSearchInput />
        <DataTableViewOptions />
      </DataTableToolbar>
      <DefaultDataTableContent query={query} />
      {query.data !== undefined && <DefaultDataTablePagination />}
    </DataTable>
  )
}
