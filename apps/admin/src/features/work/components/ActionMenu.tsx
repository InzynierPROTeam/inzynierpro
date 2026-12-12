import { Button } from '@inzpro/ui/components/button'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
} from '@inzpro/ui/components/dropdown-menu'
import { Ellipsis } from 'lucide-react'

type ActionMenuProps = { label: string; children: React.ReactNode }

export const ActionMenu: React.FC<ActionMenuProps> = ({ label, children }) => (
  <DropdownMenu>
    <DropdownMenuTrigger
      render={
        <Button
          type="button"
          aria-label={label}
          variant="outline"
          size="icon-md"
        />
      }
    >
      <Ellipsis className="size-4" />
    </DropdownMenuTrigger>
    <DropdownMenuContent
      align="end"
      className="w-max"
    >
      {children}
    </DropdownMenuContent>
  </DropdownMenu>
)
