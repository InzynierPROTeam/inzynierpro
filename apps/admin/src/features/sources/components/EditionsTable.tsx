import type { EditionSummary } from '@inzpro/api-contracts/modules/learning-content/responses'
import { descendingSort } from '@inzpro/domain/common/pagination'
import { listEditionsQueryOptions } from '@inzpro/queries/modules/admin-sources/queries'
import { createDataTableColumnHelper } from '@inzpro/ui/components/data-table/columns'
import { DataTable } from '@inzpro/ui/components/data-table/data-table'
import { useDataTable } from '@inzpro/ui/components/data-table/use-data-table'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Match } from 'effect'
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
import { availabilityNames, documentRouteApi, sourcePage } from '../utils'

const helper = createDataTableColumnHelper<typeof EditionSummary.Type>()

export const EditionsTable = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = documentRouteApi.useParams()
  const navigate = documentRouteApi.useNavigate()
  const query = sourcePage(documentRouteApi.useSearch())

  const [columns] = useState(() =>
    helper.columns([
      helper.accessor('label', {
        header: m['sources.label'](),
        enableSorting: false,
        cell: ({ row }) => (
          <Link
            className="block min-w-44 font-medium wrap-anywhere whitespace-normal hover:underline"
            to="/sources/editions/$editionId"
            params={{ editionId: row.original.id }}
          >
            {row.original.label}
          </Link>
        ),
      }),
      helper.accessor('availability', {
        header: m['sources.availability'](),
        enableSorting: false,
        cell: ({ row }) => availabilityNames[row.original.availability](),
      }),
      helper.accessor('publishedAt', {
        header: m['sources.status'](),
        enableSorting: false,
        cell: ({ row }) =>
          Match.value(row.original.publishedAt !== null).pipe(
            Match.when(true, () => m['sources.published']()),
            Match.when(false, () => m['sources.draft']()),
            Match.exhaustive,
          ),
      }),
      helper.display({
        ...actionsColumn,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <TableDetailsLink
              link={
                <Link
                  to="/sources/editions/$editionId"
                  params={{ editionId: row.original.id }}
                />
              }
            />
          </div>
        ),
      }),
    ]),
  )

  const result = useQuery({
    ...listEditionsQueryOptions(apiHttpClient, session.user.id, { params, query }),
    placeholderData: keepPreviousData,
  })

  const table = useDataTable({
    columns,
    rows: result.data?.data,
    total: result.data?.meta.total,
    getRowId: row => row.id,
    sorting: { column: 'effectiveFrom', direction: descendingSort },
    ...sourceTableOptions(query, search => void navigate({ search, replace: true })),
  })

  return (
    <DataTable
      table={table}
      labels={dataTableLabels({
        table: m['sources.editions'](),
        search: m['content.search'](),
        empty: m['sources.noEditions'](),
        total: count => m['sources.total']({ count: sourceCount(count) }),
      })}
    >
      <DefaultDataTableContent query={result} />
      {result.data && <DefaultDataTablePagination />}
    </DataTable>
  )
}
