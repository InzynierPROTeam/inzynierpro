import type * as React from 'react'
import { Button } from '~ui/components/button.js'
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from '~ui/components/empty.js'
import { Skeleton } from '~ui/components/skeleton.js'
import { TableCell, TableRow } from '~ui/components/table.js'

import { actionCellClassName, useDataTableContext } from './columns.js'
import { useDataTableLabels } from './context.js'

const skeletonRowCount = 5

export function DataTableLoading() {
  const table = useDataTableContext()
  const labels = useDataTableLabels()
  const columns = table.getVisibleLeafColumns()

  return Array.from({ length: skeletonRowCount }, (_, row) => (
    <TableRow key={row}>
      {columns.map((column, index) => (
        <TableCell
          key={column.id}
          className={actionCellClassName(column.id)}
        >
          {row === 0 && index === 0 && <span className="sr-only">{labels.loading}</span>}
          <Skeleton className="h-5 w-full max-w-40" />
        </TableCell>
      ))}
    </TableRow>
  ))
}

type DataTableMessageProps = {
  title: string
  children?: React.ReactNode
}

function DataTableMessage({ title, children }: DataTableMessageProps) {
  const table = useDataTableContext()

  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={table.getVisibleLeafColumns().length}>
        <Empty className="py-10">
          <EmptyHeader>
            <EmptyTitle>{title}</EmptyTitle>
          </EmptyHeader>
          {children !== undefined && <EmptyContent>{children}</EmptyContent>}
        </Empty>
      </TableCell>
    </TableRow>
  )
}

type DataTableEmptyProps = {
  children?: React.ReactNode
}

export function DataTableEmpty({ children }: DataTableEmptyProps) {
  const labels = useDataTableLabels()

  return <DataTableMessage title={labels.empty}>{children}</DataTableMessage>
}

type DataTableErrorProps = {
  onRetry: VoidFunction
}

export function DataTableError({ onRetry }: DataTableErrorProps) {
  const labels = useDataTableLabels()

  return (
    <DataTableMessage title={labels.error}>
      <Button
        variant="outline"
        onClick={onRetry}
      >
        {labels.retry}
      </Button>
    </DataTableMessage>
  )
}
