import type { ManagedExamSession } from '@inzpro/api-contracts/modules/admin-chambers/responses'
import { descendingSort } from '@inzpro/domain/common/pagination'
import { getManagedChambersQueryOptions } from '@inzpro/queries/modules/admin-chambers/queries'
import { Badge } from '@inzpro/ui/components/badge'
import { createDataTableColumnHelper } from '@inzpro/ui/components/data-table/columns'
import { DataTable } from '@inzpro/ui/components/data-table/data-table'
import { useDataTable } from '@inzpro/ui/components/data-table/use-data-table'
import { formatDate } from '@inzpro/utils/date'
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
import { PublicationBadge } from '~admin/features/chambers/components/PublicationBadge'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'
import { dataTableLabels } from '~admin/utils/data-table-labels'
import { clientPage, pageQuery, pageSearch } from '~admin/utils/table-search'

import { examSessionsRouteApi } from '../utils'

const helper = createDataTableColumnHelper<ManagedExamSession>()

export const ExamSessionsTable = () => {
  const { session } = staffRouteApi.useRouteContext()
  const navigate = examSessionsRouteApi.useNavigate()
  const query = pageQuery(examSessionsRouteApi.useSearch())

  const result = useQuery({
    ...getManagedChambersQueryOptions(apiHttpClient, session.user.id),
    select: chambers => ({
      ...clientPage(chambers.sessions, query),
      generalChambers: chambers.generalChambers,
    }),
  })

  const columns = helper.columns([
    helper.accessor('name', {
      header: m['examSessions.name'](),
      enableSorting: false,
      cell: ({ row }) => (
        <Link
          to="/exam-sessions/$sessionId"
          params={{ sessionId: row.original.id }}
          className="block min-w-48 font-medium wrap-anywhere whitespace-normal hover:underline"
        >
          {row.original.name}
        </Link>
      ),
    }),
    helper.accessor('generalChamberId', {
      header: m['examSessions.generalChamber'](),
      enableSorting: false,
      cell: ({ row }) =>
        result.data?.generalChambers.find(({ id }) => id === row.original.generalChamberId)
          ?.shortName,
    }),
    helper.accessor('writtenAt', {
      header: m['examSessions.writtenAt'](),
      enableSorting: false,
      cell: ({ row }) => formatDate(row.original.writtenAt, undefined, getLocale()),
    }),
    helper.accessor('isConfirmed', {
      header: m['examSessions.dateStatus'](),
      enableSorting: false,
      cell: ({ row }) => (
        <Badge variant={row.original.isConfirmed ? 'primary' : 'secondary'}>
          {row.original.isConfirmed
            ? m['examSessions.confirmedShort']()
            : m['examSessions.unconfirmed']()}
        </Badge>
      ),
    }),
    helper.accessor('published', {
      header: m['examSessions.status'](),
      enableSorting: false,
      cell: ({ row }) => <PublicationBadge published={row.original.published} />,
    }),
    helper.display({
      ...actionsColumn,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <TableDetailsLink
            link={
              <Link
                to="/exam-sessions/$sessionId"
                params={{ sessionId: row.original.id }}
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
    sorting: { column: 'writtenAt', direction: descendingSort },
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
        table: m['examSessions.title'](),
        search: m['content.search'](),
        empty: m['examSessions.empty'](),
        total: count => m['examSessions.total']({ count: formatNumber(count, getLocale()) }),
      })}
    >
      <DefaultDataTableContent query={result} />
      {result.data && <DefaultDataTablePagination />}
    </DataTable>
  )
}
