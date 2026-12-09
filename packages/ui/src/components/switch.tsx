import { Switch as SwitchPrimitive, SwitchThumb } from '@ui-sdk/react/switch'
import type * as React from 'react'
import { cn } from 'tailwind-variants'

function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive>) {
  return (
    <SwitchPrimitive
      className={cn(
        'peer bg-input/90 focus-visible:border-ring focus-visible:ring-ring/30 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-checked:bg-primary relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-transparent transition-colors outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:ring-3',
        className,
      )}
      {...props}
    >
      <SwitchThumb className="bg-background pointer-events-none block size-4 translate-x-0.5 rounded-full shadow-sm ring-0 transition-transform data-checked:translate-x-[calc(100%+2px)]" />
    </SwitchPrimitive>
  )
}

export { Switch }
