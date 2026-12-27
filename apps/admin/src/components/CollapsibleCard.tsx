import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@inzpro/ui/components/collapsible'
import { ChevronDown } from 'lucide-react'
import { cn } from 'tailwind-variants'

type CollapsibleCardProps = Omit<React.ComponentProps<typeof Collapsible>, 'title' | 'children'> & {
  children: React.ReactNode
  title: React.ReactNode
  aside?: React.ReactNode
}

export const CollapsibleCard = ({
  title,
  aside,
  children,
  className,
  ...props
}: CollapsibleCardProps) => (
  <Collapsible
    className={cn('bg-card flex min-w-0 flex-col rounded-2xl border wrap-anywhere', className)}
    {...props}
  >
    <div className="flex min-w-0 flex-wrap items-center">
      <h3 className="flex min-w-0 flex-1">
        <CollapsibleTrigger className="group/card focus-visible:ring-ring/50 hover:bg-muted/50 flex min-w-0 flex-1 items-center justify-between gap-4 rounded-2xl px-4 py-4 text-left font-medium outline-none focus-visible:ring-3">
          <span className="flex min-w-0 flex-wrap items-center gap-2">{title}</span>
          <ChevronDown
            aria-hidden
            className="text-muted-foreground ease-out-strong size-4 shrink-0 transition-transform duration-200 group-data-panel-open/card:rotate-180 motion-reduce:transition-none"
          />
        </CollapsibleTrigger>
      </h3>
      {aside}
    </div>
    <CollapsibleContent>
      <div className="flex min-w-0 flex-col gap-4 px-4 pb-4">{children}</div>
    </CollapsibleContent>
  </Collapsible>
)
