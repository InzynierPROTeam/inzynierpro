import type { EditionRelocation } from '@inzpro/api-contracts/modules/learning-content/responses'
import { descendingSort } from '@inzpro/domain/common/pagination'
import { listRelocationsQueryOptions } from '@inzpro/queries/modules/admin-sources/queries'
import { createDataTableColumnHelper } from '@inzpro/ui/components/data-table/columns'
import { DataTable } from '@inzpro/ui/components/data-table/data-table'
import { useDataTable } from '@inzpro/ui/components/data-table/use-data-table'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import {
  DefaultDataTableContent,
  DefaultDataTablePagination,
} from '~admin/components/DefaultDataTable'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { dataTableLabels } from '~admin/utils/data-table-labels'

import { sourceCount, sourceTableOptions } from '../utils'
import { sectionLabel, editionIndexRouteApi, sourcePage } from '../utils'

const helper = createDataTableColumnHelper<typeof EditionRelocation.Type>()

export const RelocationsTable = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = editionIndexRouteApi.useParams()
  const navigate = editionIndexRouteApi.useNavigate()
  const query = sourcePage(editionIndexRouteApi.useSearch())

  const [columns] = useState(() =>
    helper.columns([
      helper.accessor('fromAddress', {
        header: m['sources.relocations'](),
        enableSorting: false,
        cell: ({ row }) => (
          <span className="wrap-anywhere whitespace-normal">
            {sectionLabel(row.original.fromAddress)} → {sectionLabel(row.original.toAddress)}
          </span>
        ),
      }),
      helper.accessor('reason', {
        header: m['sources.moveReason'](),
        enableSorting: false,
        cell: ({ row }) => (
          <span className="wrap-anywhere whitespace-normal">{row.original.reason}</span>
        ),
      }),
    ]),
  )

  const result = useQuery({
    ...listRelocationsQueryOptions(apiHttpClient, session.user.id, { params, query }),
    placeholderData: keepPreviousData,
  })

  const table = useDataTable({
    columns,
    rows: result.data?.data,
    total: result.data?.meta.total,
    getRowId: row => row.fromAddress,
    sorting: { column: 'createdAt', direction: descendingSort },
    ...sourceTableOptions(query, search => void navigate({ search, replace: true })),
  })

  return (
    <DataTable
      table={table}
      labels={dataTableLabels({
        table: m['sources.relocations'](),
        search: m['content.search'](),
        empty: m['sources.noRelocations'](),
        total: count => m['sources.total']({ count: sourceCount(count) }),
      })}
    >
      <DefaultDataTableContent query={result} />
      {result.data && <DefaultDataTablePagination />}
    </DataTable>
  )
}
