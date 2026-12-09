import type { PartProps } from '@ui-sdk/react/primitive'
import {
  Radio as RadioPrimitive,
  RadioGroup as RadioGroupPrimitive,
  RadioIndicator,
  type RadioGroupOptions,
  type RadioGroupState,
} from '@ui-sdk/react/radio'
import type * as React from 'react'
import { cn } from 'tailwind-variants'

type RadioGroupChangeDetails = Parameters<NonNullable<RadioGroupOptions['onValueChange']>>[1]

type RadioGroupProps<Value extends string> = Omit<RadioGroupOptions<Value>, 'onValueChange'> &
  Omit<PartProps<'div', RadioGroupState>, 'defaultValue' | 'onChange' | 'onSelect'> & {
    onValueChange?: (value: Value, details: RadioGroupChangeDetails) => void
  }

function RadioGroup<Value extends string = string>({
  className,
  onValueChange,
  ...props
}: RadioGroupProps<Value>) {
  return (
    <RadioGroupPrimitive<Value>
      className={cn('grid w-full gap-3', className)}
      onValueChange={(value, details) => {
        if (value !== null) {
          onValueChange?.(value, details)
        }
      }}
      {...props}
    />
  )
}

function RadioGroupItem({ className, ...props }: React.ComponentProps<typeof RadioPrimitive>) {
  return (
    <RadioPrimitive
      className={cn(
        'group/radio-group-item peer bg-input/90 focus-visible:border-ring focus-visible:ring-ring/30 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:bg-primary data-checked:text-primary-foreground dark:data-checked:bg-primary relative flex aspect-square size-4 shrink-0 rounded-full border border-transparent outline-none group-has-[:focus-visible]/field-label:border-transparent group-has-[:focus-visible]/field-label:ring-0 after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:ring-3',
        className,
      )}
      {...props}
    >
      <RadioIndicator className="flex size-4 items-center justify-center">
        <span className="bg-primary-foreground absolute start-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full rtl:translate-x-1/2 dark:size-2.5" />
      </RadioIndicator>
    </RadioPrimitive>
  )
}

function RadioGroupItemRaw({ className, ...props }: React.ComponentProps<typeof RadioPrimitive>) {
  return (
    <RadioPrimitive
      className={cn(
        'focus-visible:ring-ring outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export { RadioGroup, RadioGroupItem, RadioGroupItemRaw }
