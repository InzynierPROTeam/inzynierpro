import { Button } from '@inzpro/ui/components/button'
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from '@inzpro/ui/components/popover'
import { CircleHelp } from 'lucide-react'
import type React from 'react'

type BridgesHelpProps = { bridgeLimit: number }

export const BridgesHelp: React.FC<BridgesHelpProps> = ({ bridgeLimit }) => (
  <Popover>
    <PopoverTrigger
      render={
        <Button
          variant="ghost"
          size="icon-xs"
          className="text-muted-foreground rounded-full"
          aria-label="Czym są mosty?"
        />
      }
    >
      <CircleHelp className="size-3.5" />
    </PopoverTrigger>
    <PopoverContent
      align="start"
      className="w-72"
    >
      <PopoverTitle>Czym są mosty?</PopoverTitle>
      <PopoverDescription>
        Most chroni Twoją serię, gdy opuścisz dzień nauki. Zużywa się sam, kiedy wrócisz i zaliczysz
        kolejny dzień.
      </PopoverDescription>
      <p className="text-muted-foreground">
        Dostajesz go za każde 7 dni serii, za zdany egzamin próbny i za ukończoną rundę nauki.
        Możesz mieć najwyżej {bridgeLimit}.
      </p>
    </PopoverContent>
  </Popover>
)
