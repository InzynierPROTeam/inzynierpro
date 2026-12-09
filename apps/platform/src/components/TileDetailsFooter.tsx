import { CardFooter } from '@inzpro/ui/components/card'
import { ChevronRight } from 'lucide-react'

export const TileDetailsFooter = () => (
  <CardFooter className="justify-end">
    <span
      aria-hidden
      className="flex items-center gap-0.5 text-xs text-current/70"
    >
      Zobacz szczegóły
      <ChevronRight className="size-4 transition-transform group-hover/card:translate-x-0.5" />
    </span>
  </CardFooter>
)
