import { CheckboxGroup as CheckboxGroupPrimitive } from '@ui-sdk/react/checkbox'
import type * as React from 'react'
import { cn } from 'tailwind-variants'

function CheckboxGroup({
  className,
  ...props
}: React.ComponentProps<typeof CheckboxGroupPrimitive>) {
  return (
    <CheckboxGroupPrimitive
      className={cn('grid w-full gap-3', className)}
      {...props}
    />
  )
}

export { CheckboxGroup }
