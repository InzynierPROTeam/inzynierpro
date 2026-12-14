import { descendingSort } from '@inzpro/domain/common/pagination'
import { functionalUpdate, type RowData } from '@tanstack/react-table'

import { type DataTableColumn, useAppTable } from './columns.js'

export type DataTableSorting = {
  readonly column: string
  readonly direction: 'asc' | 'desc'
}

export type DataTablePageState = {
  readonly page: number
  readonly pageSize: number
}

export type DataTableSelection = {
  readonly selectedRowIds: ReadonlyArray<string>
  readonly onSelectedRowIdsChange: (rowIds: ReadonlyArray<string>) => void
}

type UseDataTableOptions<Row extends RowData> = {
  columns: ReadonlyArray<DataTableColumn<Row>>
  rows: ReadonlyArray<Row> | undefined
  total: number | undefined
  getRowId: (row: Row) => string
  sorting: DataTableSorting
  onSortingChange: (sorting: DataTableSorting) => void
  pagination: DataTablePageState
  onPaginationChange: (pagination: DataTablePageState) => void
  hiddenColumns: ReadonlyArray<string>
  onHiddenColumnsChange: (hiddenColumns: ReadonlyArray<string>) => void
  selection?: DataTableSelection
}

const noRows: ReadonlyArray<never> = []

export const useDataTable = <Row extends RowData>({
  columns,
  rows = noRows,
  total = 0,
  getRowId,
  sorting,
  onSortingChange,
  pagination,
  onPaginationChange,
  hiddenColumns,
  onHiddenColumnsChange,
  selection,
}: UseDataTableOptions<Row>) => {
  const sortingState = [{ id: sorting.column, desc: sorting.direction === descendingSort }]
  const paginationState = { pageIndex: pagination.page - 1, pageSize: pagination.pageSize }
  const columnVisibility = Object.fromEntries(hiddenColumns.map(columnId => [columnId, false]))

  const rowSelection =
    selection &&
    Object.fromEntries(selection.selectedRowIds.map((rowId): [string, true] => [rowId, true]))

  return useAppTable({
    columns,
    data: rows,
    getRowId,
    rowCount: total,
    manualSorting: true,
    manualPagination: true,
    autoResetPageIndex: false,
    enableSortingRemoval: false,
    sortDescFirst: false,
    state: {
      sorting: sortingState,
      pagination: paginationState,
      columnVisibility,
      ...(rowSelection && { rowSelection }),
    },
    ...(selection && {
      onRowSelectionChange: updater => {
        selection.onSelectedRowIdsChange(Object.keys(functionalUpdate(updater, rowSelection ?? {})))
      },
    }),
    onSortingChange: updater => {
      const [next] = functionalUpdate(updater, sortingState)

      if (next !== undefined) {
        onSortingChange({ column: next.id, direction: next.desc ? 'desc' : 'asc' })
      }
    },
    onPaginationChange: updater => {
      const { pageIndex, pageSize } = functionalUpdate(updater, paginationState)
      const page = pageSize === pagination.pageSize ? pageIndex + 1 : 1

      onPaginationChange({ page, pageSize })
    },
    onColumnVisibilityChange: updater => {
      const next = functionalUpdate(updater, columnVisibility)

      onHiddenColumnsChange(Object.keys(next).filter(columnId => !next[columnId]))
    },
  })
}
