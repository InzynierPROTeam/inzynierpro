import { Button } from '@inzpro/ui/components/button'
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@inzpro/ui/components/popover'
import { CircleHelp } from 'lucide-react'

import { BricksExplanation } from './BricksExplanation'

export const BricksHelp = () => (
  <Popover>
    <PopoverTrigger
      render={
        <Button
          variant="ghost"
          size="icon-xs"
          className="text-muted-foreground rounded-full"
          aria-label="Czym są cegiełki?"
        />
      }
    >
      <CircleHelp className="size-3.5" />
    </PopoverTrigger>
    <PopoverContent
      align="start"
      className="w-80"
    >
      <PopoverTitle>Czym są cegiełki?</PopoverTitle>
      <BricksExplanation />
    </PopoverContent>
  </Popover>
)
