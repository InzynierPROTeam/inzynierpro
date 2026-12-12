import type { Row, RowData } from '@tanstack/react-table'
import { CheckIcon, EllipsisIcon, MinusIcon } from 'lucide-react'
import type * as React from 'react'
import { cn } from 'tailwind-variants'
import { Button } from '~ui/components/button.js'
import { Checkbox } from '~ui/components/checkbox.js'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '~ui/components/dropdown-menu.js'

import { type dataTableFeatures, useDataTableContext } from './columns.js'
import { useDataTableLabels } from './context.js'

export function DataTableDateCell({ className, ...props }: React.ComponentProps<'time'>) {
  return (
    <time
      className={cn('whitespace-nowrap', className)}
      {...props}
    />
  )
}

type DataTableBooleanCellProps = {
  value: boolean
}

export function DataTableBooleanCell({ value }: DataTableBooleanCellProps) {
  const labels = useDataTableLabels()
  const Icon = value ? CheckIcon : MinusIcon

  return (
    <>
      <Icon
        aria-hidden
        className={cn('size-4', !value && 'text-muted-foreground')}
      />
      <span className="sr-only">{value ? labels.yes : labels.no}</span>
    </>
  )
}

type DataTableTextCellProps = {
  children: string
}

export function DataTableTextCell({ children }: DataTableTextCellProps) {
  return (
    <span
      title={children}
      className="block max-w-64 truncate"
    >
      {children}
    </span>
  )
}

export function DataTableActionsHeader() {
  const labels = useDataTableLabels()

  return <span className="sr-only">{labels.rowActions}</span>
}

type DataTableActionsProps = {
  label: string
  children: React.ReactNode
}

export function DataTableActions({ label, children }: DataTableActionsProps) {
  return (
    <div className="flex justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={label}
            />
          }
        >
          <EllipsisIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-auto"
        >
          {children}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

export function DataTableSelectAll() {
  const table = useDataTableContext()
  const labels = useDataTableLabels()

  return (
    <Checkbox
      aria-label={labels.selectAllRows}
      checked={table.getIsAllPageRowsSelected()}
      onCheckedChange={checked => table.toggleAllPageRowsSelected(checked)}
    />
  )
}

type DataTableSelectRowProps<Data extends RowData> = {
  row: Row<typeof dataTableFeatures, Data>
}

export function DataTableSelectRow<Data extends RowData>({ row }: DataTableSelectRowProps<Data>) {
  const labels = useDataTableLabels()

  return (
    <Checkbox
      aria-label={labels.selectRow}
      checked={row.getIsSelected()}
      onCheckedChange={checked => row.toggleSelected(checked)}
    />
  )
}
