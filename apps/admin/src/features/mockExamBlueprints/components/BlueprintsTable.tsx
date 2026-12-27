import type { ManagedExamBlueprint } from '@inzpro/api-contracts/modules/exam-blueprints/responses'
import { descendingSort } from '@inzpro/domain/common/pagination'
import {
  getExamBlueprintOptionsQueryOptions,
  getManagedExamBlueprintsQueryOptions,
} from '@inzpro/queries/modules/admin-exam-blueprints/queries'
import { createDataTableColumnHelper } from '@inzpro/ui/components/data-table/columns'
import { DataTable } from '@inzpro/ui/components/data-table/data-table'
import { useDataTable } from '@inzpro/ui/components/data-table/use-data-table'
import { formatNumber } from '@inzpro/utils/number'
import { joinWithDivider } from '@inzpro/utils/string'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import {
  actionsColumn,
  DefaultDataTableContent,
  DefaultDataTablePagination,
  TableDetailsLink,
} from '~admin/components/DefaultDataTable'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'
import { dataTableLabels } from '~admin/utils/data-table-labels'
import { pageSearch } from '~admin/utils/table-search'

import { blueprintsPage, blueprintsRouteApi } from '../utils'

const helper = createDataTableColumnHelper<ManagedExamBlueprint>()

export const BlueprintsTable = () => {
  const { session } = staffRouteApi.useRouteContext()
  const navigate = blueprintsRouteApi.useNavigate()
  const query = blueprintsPage(blueprintsRouteApi.useSearch())

  const options = useQuery(getExamBlueprintOptionsQueryOptions(apiHttpClient, session.user.id))

  const pathNames = new Map(options.data?.paths.map(path => [path.id, path.name]))

  const columns = helper.columns([
    helper.display({
      id: 'sections',
      header: m['mockExamBlueprints.sections'](),
      cell: ({ row }) => (
        <Link
          to="/mock-exam-blueprints/$blueprintId"
          params={{ blueprintId: row.original.id }}
          className="font-medium wrap-anywhere hover:underline"
        >
          {joinWithDivider(row.original.sections.map(({ name }) => name))}
        </Link>
      ),
    }),
    helper.accessor('version', {
      header: m['mockExamBlueprints.versionColumn'](),
      enableSorting: false,
    }),
    helper.accessor('durationMinutes', {
      header: m['mockExamBlueprints.durationColumn'](),
      enableSorting: false,
    }),
    helper.accessor('passThreshold', {
      header: m['mockExamBlueprints.thresholdColumn'](),
      enableSorting: false,
    }),
    helper.accessor('pathIds', {
      header: m['mockExamBlueprints.pathsColumn'](),
      enableSorting: false,
      cell: ({ row }) =>
        row.original.pathIds.length === 0
          ? m['mockExamBlueprints.unassigned']()
          : joinWithDivider(row.original.pathIds.map(pathId => pathNames.get(pathId))),
    }),
    helper.display({
      ...actionsColumn,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <TableDetailsLink
            link={
              <Link
                to="/mock-exam-blueprints/$blueprintId"
                params={{ blueprintId: row.original.id }}
              />
            }
          />
        </div>
      ),
    }),
  ])

  const result = useQuery({
    ...getManagedExamBlueprintsQueryOptions(apiHttpClient, session.user.id, { query }),
    placeholderData: keepPreviousData,
  })

  const table = useDataTable({
    columns,
    rows: result.data?.data,
    total: result.data?.meta.total,
    getRowId: row => row.id,
    sorting: { column: 'version', direction: descendingSort },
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
        table: m['mockExamBlueprints.title'](),
        search: m['content.search'](),
        empty: m['mockExamBlueprints.empty'](),
        total: count => m['mockExamBlueprints.total']({ count: formatNumber(count, getLocale()) }),
      })}
    >
      <DefaultDataTableContent query={result} />
      {result.data && <DefaultDataTablePagination />}
    </DataTable>
  )
}
