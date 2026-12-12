import { Predicate } from 'effect'
import { Columns3Icon } from 'lucide-react'
import { Button } from '~ui/components/button.js'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '~ui/components/dropdown-menu.js'

import { useDataTableContext } from './columns.js'
import { useDataTableLabels } from './context.js'

export function DataTableViewOptions() {
  const table = useDataTableContext()
  const labels = useDataTableLabels()
  const columns = table.getAllLeafColumns().filter(column => column.getCanHide())

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            className="ms-auto"
          />
        }
      >
        <Columns3Icon data-icon="inline-start" />
        {labels.columns}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {columns.map(column => (
          <DropdownMenuCheckboxItem
            key={column.id}
            value={column.id}
            checked={column.getIsVisible()}
            onCheckedChange={visible => column.toggleVisibility(visible)}
          >
            {Predicate.isString(column.columnDef.header) ? column.columnDef.header : column.id}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
