import type { AppTableComponent } from '@tanstack/react-table'
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from 'lucide-react'
import type * as React from 'react'
import { cn } from 'tailwind-variants'
import { Button } from '~ui/components/button.js'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '~ui/components/table.js'

import { type dataTableFeatures, actionCellClassName, useDataTableContext } from './columns.js'
import { type DataTableLabels, DataTableLabelsContext, useDataTableLabels } from './context.js'

type DataTableProps = React.ComponentProps<'div'> & {
  table: { readonly AppTable: AppTableComponent<typeof dataTableFeatures> }
  labels: DataTableLabels
}

export function DataTable({ table, labels, className, ...props }: DataTableProps) {
  return (
    <table.AppTable>
      <DataTableLabelsContext value={labels}>
        <div
          data-slot="data-table"
          className={cn('flex min-w-0 flex-col gap-3', className)}
          {...props}
        />
      </DataTableLabelsContext>
    </table.AppTable>
  )
}

export function DataTableToolbar({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="data-table-toolbar"
      className={cn('flex flex-wrap items-center gap-2', className)}
      {...props}
    />
  )
}

const ariaSort = { asc: 'ascending', desc: 'descending' } as const

const sortIcons = { asc: ArrowUpIcon, desc: ArrowDownIcon, none: ArrowUpDownIcon }

function DataTableHeadings() {
  const table = useDataTableContext()

  return table.getHeaderGroups().map(group => (
    <TableRow
      key={group.id}
      className="hover:bg-transparent"
    >
      {group.headers.map(header => {
        const { column } = header
        const sorted = column.getIsSorted() || undefined
        const SortIcon = sortIcons[sorted ?? 'none']

        return (
          <TableHead
            key={header.id}
            className={actionCellClassName(column.id)}
            aria-sort={sorted === undefined ? undefined : ariaSort[sorted]}
          >
            {column.getCanSort() ? (
              <Button
                variant="ghost"
                size="sm"
                className="-ms-3"
                onClick={() => column.toggleSorting()}
              >
                <table.FlexRender header={header} />
                <SortIcon
                  aria-hidden
                  data-icon="inline-end"
                  className={cn(sorted === undefined && 'opacity-50')}
                />
              </Button>
            ) : (
              <table.FlexRender header={header} />
            )}
          </TableHead>
        )
      })}
    </TableRow>
  ))
}

export function DataTableContent({ children, ...props }: React.ComponentProps<typeof Table>) {
  const labels = useDataTableLabels()

  return (
    <div className="bg-card overflow-hidden rounded-3xl border">
      <Table
        aria-label={labels.table}
        {...props}
      >
        <TableHeader>
          <DataTableHeadings />
        </TableHeader>
        <TableBody>{children}</TableBody>
      </Table>
    </div>
  )
}

export function DataTableRows() {
  const table = useDataTableContext()

  return table.getRowModel().rows.map(row => (
    <TableRow
      key={row.id}
      data-state={row.getIsSelected() ? 'selected' : undefined}
    >
      {row.getVisibleCells().map(cell => (
        <TableCell
          key={cell.id}
          className={actionCellClassName(cell.column.id)}
        >
          <table.FlexRender cell={cell} />
        </TableCell>
      ))}
    </TableRow>
  ))
}
