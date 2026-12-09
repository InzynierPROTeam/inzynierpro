import {
  Slider as SliderPrimitive,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from '@ui-sdk/react/slider'
import type * as React from 'react'
import { cn } from 'tailwind-variants'

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...props
}: React.ComponentProps<typeof SliderPrimitive>) {
  const fallbackValues = Array.isArray(defaultValue) ? defaultValue : [min, max]
  const values = Array.isArray(value) ? value : fallbackValues
  const nameSingleThumb = values.length === 1

  return (
    <SliderPrimitive
      className={cn('data-horizontal:w-full data-vertical:h-full', className)}
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      thumbAlignment="edge"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      {...props}
    >
      <SliderControl className="relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-col">
        <SliderTrack className="bg-input/90 relative grow overflow-hidden rounded-full select-none data-horizontal:h-2 data-horizontal:w-full data-vertical:h-full data-vertical:w-2">
          <SliderIndicator className="bg-primary select-none data-horizontal:h-full data-vertical:w-full" />
        </SliderTrack>
        {values.map((_, index) => (
          <SliderThumb
            key={index}
            index={index}
            aria-label={nameSingleThumb ? ariaLabel : undefined}
            aria-labelledby={nameSingleThumb ? ariaLabelledBy : undefined}
            className="hover:ring-ring/30 has-focus-visible:ring-ring/30 block h-4 w-6 shrink-0 rounded-full bg-white shadow-md ring-1 ring-black/10 transition-[color,box-shadow,background-color] select-none not-dark:bg-clip-padding hover:ring-4 has-focus-visible:ring-4 data-disabled:pointer-events-none data-disabled:opacity-50 data-vertical:h-6 data-vertical:w-4"
          />
        ))}
      </SliderControl>
    </SliderPrimitive>
  )
}

export { Slider }
