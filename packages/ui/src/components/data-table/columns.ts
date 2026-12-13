import {
  type ColumnDef,
  columnVisibilityFeature,
  createTableHook,
  type RowData,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
} from '@tanstack/react-table'

export const dataTableFeatures = tableFeatures({
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
})

export type DataTableColumn<Row extends RowData> = ColumnDef<typeof dataTableFeatures, Row, unknown>

export const {
  useAppTable,
  useTableContext: useDataTableContext,
  createAppColumnHelper: createDataTableColumnHelper,
} = createTableHook({ features: dataTableFeatures })

export const dataTableActionsColumn = {
  id: 'actions',
  enableHiding: false,
}

export const actionCellClassName = (columnId: string) =>
  columnId === dataTableActionsColumn.id
    ? 'sticky right-0 z-10 w-px bg-card shadow-[-1px_0_var(--border)]'
    : undefined
