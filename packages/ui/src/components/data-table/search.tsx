import { SearchIcon } from 'lucide-react'
import type * as React from 'react'
import { cn } from 'tailwind-variants'
import { Input } from '~ui/components/input.js'

import { useDataTableLabels } from './context.js'

type DataTableSearchProps = Omit<React.ComponentProps<typeof Input>, 'onChange' | 'value'> & {
  value: string
  onValueChange: (value: string) => void
}

export function DataTableSearch({
  value,
  onValueChange,
  className,
  ...props
}: DataTableSearchProps) {
  const labels = useDataTableLabels()

  return (
    <div className="relative min-w-0 flex-1 sm:max-w-xs">
      <SearchIcon
        aria-hidden
        className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2"
      />
      <Input
        type="search"
        aria-label={labels.search}
        placeholder={labels.search}
        value={value}
        onChange={event => onValueChange(event.target.value)}
        className={cn('ps-9', className)}
        {...props}
      />
    </div>
  )
}
