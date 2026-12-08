import type React from 'react'
import { cn } from 'tailwind-variants'

export const Reveal: React.FC<React.ComponentProps<'div'>> = ({
  className,
  children,
  ...props
}) => (
  <div
    className={cn(
      'ease-out-strong grid grid-rows-[1fr] transition-[grid-template-rows,opacity] duration-200 motion-reduce:transition-none starting:grid-rows-[0fr] starting:opacity-0',
      className,
    )}
    {...props}
  >
    <div className="min-h-0 overflow-hidden">{children}</div>
  </div>
)
