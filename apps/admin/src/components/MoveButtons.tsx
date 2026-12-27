import { Button } from '@inzpro/ui/components/button'
import { ArrowDown, ArrowUp } from 'lucide-react'

type MoveButtonsProps = {
  upLabel: string
  downLabel: string
  pending: boolean
  first: boolean
  last: boolean
  onMove: (offset: number) => void
}

export const MoveButtons = ({
  upLabel,
  downLabel,
  pending,
  first,
  last,
  onMove,
}: MoveButtonsProps) => (
  <div className="flex items-center justify-end gap-1">
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={upLabel}
      disabled={pending || first}
      onClick={() => onMove(-1)}
    >
      <ArrowUp aria-hidden="true" />
    </Button>
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={downLabel}
      disabled={pending || last}
      onClick={() => onMove(1)}
    >
      <ArrowDown aria-hidden="true" />
    </Button>
  </div>
)
