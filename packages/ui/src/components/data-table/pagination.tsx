import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import type * as React from 'react'
import { cn } from 'tailwind-variants'
import { Button } from '~ui/components/button.js'
import { Input } from '~ui/components/input.js'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '~ui/components/select.js'

import { useDataTableContext } from './columns.js'
import { useDataTableLabels } from './context.js'

const usePages = () => {
  const table = useDataTableContext()

  return {
    table,
    pageIndex: table.state.pagination.pageIndex,
    pageSize: table.state.pagination.pageSize,
    pageCount: Math.max(1, table.getPageCount()),
  }
}

export function DataTablePagination({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="data-table-pagination"
      className={cn('flex flex-wrap items-center justify-end gap-3 text-sm', className)}
      {...props}
    />
  )
}

export function DataTableTotal() {
  const table = useDataTableContext()
  const labels = useDataTableLabels()

  return <p className="text-muted-foreground me-auto">{labels.total(table.getRowCount())}</p>
}

export function DataTableSelectedCount() {
  const table = useDataTableContext()
  const labels = useDataTableLabels()

  return (
    <p
      aria-live="polite"
      className="text-muted-foreground me-auto"
    >
      {labels.selected(Object.keys(table.state.rowSelection).length)}
    </p>
  )
}

type DataTablePageSizeProps = {
  options: ReadonlyArray<number>
}

export function DataTablePageSize({ options }: DataTablePageSizeProps) {
  const { table, pageSize } = usePages()
  const labels = useDataTableLabels()

  return (
    <div className="flex items-center gap-2">
      <span aria-hidden>{labels.rowsPerPage}</span>
      <Select
        value={String(pageSize)}
        onValueChange={value => table.setPageSize(Number(value))}
      >
        <SelectTrigger
          size="sm"
          aria-label={labels.rowsPerPage}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map(option => (
            <SelectItem
              key={option}
              value={String(option)}
            >
              {String(option)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

const pageField = 'page'

export function DataTablePageJump() {
  const { table, pageIndex, pageCount } = usePages()
  const labels = useDataTableLabels()

  const jump = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()

    const requested = Math.trunc(Number(new FormData(event.currentTarget).get(pageField)))

    event.currentTarget.reset()

    if (requested >= 1) {
      table.setPageIndex(Math.min(requested, pageCount) - 1)
    }
  }

  return (
    <form
      key={pageIndex}
      noValidate
      onSubmit={jump}
      className="flex items-center gap-2"
    >
      <span aria-hidden>{labels.page}</span>
      <Input
        name={pageField}
        type="number"
        inputMode="numeric"
        min={1}
        max={pageCount}
        aria-label={labels.page}
        defaultValue={String(pageIndex + 1)}
        className="h-8 w-16"
      />
      <span>{labels.ofPages(pageCount)}</span>
    </form>
  )
}

export function DataTablePageButtons() {
  const { table, pageIndex, pageCount } = usePages()
  const labels = useDataTableLabels()

  return (
    <div className="flex gap-1">
      <Button
        variant="outline"
        size="icon-md"
        aria-label={labels.previousPage}
        disabled={!table.getCanPreviousPage()}
        onClick={() => table.setPageIndex(Math.min(pageIndex, pageCount) - 1)}
      >
        <ChevronLeftIcon />
      </Button>
      <Button
        variant="outline"
        size="icon-md"
        aria-label={labels.nextPage}
        disabled={!table.getCanNextPage()}
        onClick={() => table.nextPage()}
      >
        <ChevronRightIcon />
      </Button>
    </div>
  )
}
