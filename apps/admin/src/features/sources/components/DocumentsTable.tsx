import type { SourceDocument } from '@inzpro/api-contracts/modules/learning-content/responses'
import { ascendingSort } from '@inzpro/domain/common/pagination'
import { listDocumentsQueryOptions } from '@inzpro/queries/modules/admin-sources/queries'
import { createDataTableColumnHelper } from '@inzpro/ui/components/data-table/columns'
import { DataTable } from '@inzpro/ui/components/data-table/data-table'
import { useDataTable } from '@inzpro/ui/components/data-table/use-data-table'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import {
  actionsColumn,
  DefaultDataTableContent,
  DefaultDataTablePagination,
  TableDetailsLink,
} from '~admin/components/DefaultDataTable'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { dataTableLabels } from '~admin/utils/data-table-labels'

import { sourceCount, sourceTableOptions } from '../utils'
import { documentsRouteApi, sourcePage } from '../utils'

const helper = createDataTableColumnHelper<typeof SourceDocument.Type>()

export const DocumentsTable = () => {
  const { session } = staffRouteApi.useRouteContext()
  const navigate = documentsRouteApi.useNavigate()
  const query = sourcePage(documentsRouteApi.useSearch())

  const [columns] = useState(() =>
    helper.columns([
      helper.accessor('title', {
        header: m['sources.name'](),
        enableSorting: false,
        cell: ({ row }) => (
          <Link
            className="block min-w-48 font-medium wrap-anywhere whitespace-normal hover:underline"
            to="/sources/$documentId"
            params={{ documentId: row.original.id }}
          >
            {row.original.title}
          </Link>
        ),
      }),
      helper.accessor('abbreviation', {
        header: m['sources.abbreviation'](),
        enableSorting: false,
      }),
      helper.accessor('code', { header: m['sources.code'](), enableSorting: false }),
      helper.display({
        ...actionsColumn,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <TableDetailsLink
              link={
                <Link
                  to="/sources/$documentId"
                  params={{ documentId: row.original.id }}
                />
              }
            />
          </div>
        ),
      }),
    ]),
  )

  const result = useQuery({
    ...listDocumentsQueryOptions(apiHttpClient, session.user.id, { query }),
    placeholderData: keepPreviousData,
  })

  const table = useDataTable({
    columns,
    rows: result.data?.data,
    total: result.data?.meta.total,
    getRowId: row => row.id,
    sorting: { column: 'title', direction: ascendingSort },
    ...sourceTableOptions(query, search => void navigate({ search, replace: true })),
  })

  return (
    <DataTable
      table={table}
      labels={dataTableLabels({
        table: m['sources.title'](),
        search: m['content.search'](),
        empty: m['sources.empty'](),
        total: count => m['sources.total']({ count: sourceCount(count) }),
      })}
    >
      <DefaultDataTableContent query={result} />
      {result.data && <DefaultDataTablePagination />}
    </DataTable>
  )
}
