import {
  Timeline as TimelinePrimitive,
  TimelineItem as TimelineItemPrimitive,
  TimelineMarker as TimelineMarkerPrimitive,
  TimelineTime as TimelineTimePrimitive,
  TimelineTitle as TimelineTitlePrimitive,
} from '@ui-sdk/react/timeline'
import type * as React from 'react'
import { cn } from 'tailwind-variants'

function Timeline({ ...props }: React.ComponentProps<typeof TimelinePrimitive>) {
  return <TimelinePrimitive {...props} />
}

function TimelineItem({ className, ...props }: React.ComponentProps<typeof TimelineItemPrimitive>) {
  return (
    <TimelineItemPrimitive
      className={cn(
        'focus-visible:ring-ring/50 flex flex-col items-center gap-2 rounded-xl outline-none focus-visible:ring-3',
        className,
      )}
      {...props}
    />
  )
}

function TimelineMarker({
  className,
  ...props
}: React.ComponentProps<typeof TimelineMarkerPrimitive>) {
  return (
    <TimelineMarkerPrimitive
      className={cn(
        'border-border bg-background data-complete:border-muted-foreground data-complete:bg-muted-foreground data-current:border-primary data-current:bg-primary size-3 shrink-0 rounded-full border-2 transition-colors',
        className,
      )}
      {...props}
    />
  )
}

function TimelineTitle({
  className,
  ...props
}: React.ComponentProps<typeof TimelineTitlePrimitive>) {
  return (
    <TimelineTitlePrimitive
      className={cn('text-sm leading-tight font-medium', className)}
      {...props}
    />
  )
}

function TimelineTime({ className, ...props }: React.ComponentProps<typeof TimelineTimePrimitive>) {
  return (
    <TimelineTimePrimitive
      className={cn('text-muted-foreground text-xs', className)}
      {...props}
    />
  )
}

export { Timeline, TimelineItem, TimelineMarker, TimelineTime, TimelineTitle }
