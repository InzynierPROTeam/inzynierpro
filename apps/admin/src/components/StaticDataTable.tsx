import { ascendingSort } from '@inzpro/domain/common/pagination'
import type { DataTableColumn } from '@inzpro/ui/components/data-table/columns'
import {
  DataTable,
  DataTableContent,
  DataTableRows,
} from '@inzpro/ui/components/data-table/data-table'
import { useDataTable } from '@inzpro/ui/components/data-table/use-data-table'
import { constVoid } from 'effect/Function'
import { dataTableLabels } from '~admin/utils/data-table-labels'

type StaticDataTableProps<Row extends Record<string, unknown>> = {
  label: string
  columns: ReadonlyArray<DataTableColumn<Row>>
  rows: ReadonlyArray<Row>
  getRowId: (row: Row) => string
}

export function StaticDataTable<Row extends Record<string, unknown>>({
  label,
  columns,
  rows,
  getRowId,
}: StaticDataTableProps<Row>) {
  const table = useDataTable({
    columns,
    rows,
    total: rows.length,
    getRowId,
    sorting: { column: '', direction: ascendingSort },
    onSortingChange: constVoid,
    hiddenColumns: [],
    onHiddenColumnsChange: constVoid,
    pagination: { page: 1, pageSize: rows.length },
    onPaginationChange: constVoid,
  })

  return (
    <DataTable
      table={table}
      labels={dataTableLabels({ table: label, search: '', empty: '', total: () => '' })}
    >
      <DataTableContent>
        <DataTableRows />
      </DataTableContent>
    </DataTable>
  )
}
