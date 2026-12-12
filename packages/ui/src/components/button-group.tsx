import { mergeProps, renderElement, type RenderProp } from '@ui-sdk/react/primitive'
import type * as React from 'react'
import { tv, cn, type VariantProps } from 'tailwind-variants'

import { Separator } from './separator.js'

const buttonGroupVariants = tv({
  base: "flex w-fit items-stretch *:focus-visible:relative *:focus-visible:z-10 has-[>[data-slot=button-group]]:gap-2 has-[>[data-variant=outline]]:*:data-[slot=input-group]:border-border has-[>[data-variant=outline]]:*:data-[slot=select-trigger]:border-border has-[>[data-variant=outline]]:[&>[data-slot=input-group]:has(:focus-visible)]:border-ring has-[>[data-variant=outline]]:[&>[data-slot=select-trigger]:focus-visible]:border-ring has-[select[aria-hidden=true]:last-child]:[&>[data-slot=select-trigger]:last-of-type]:rounded-e-4xl [&>[data-slot=select-trigger]:not([class*='w-'])]:w-fit [&>input]:flex-1 has-[>[data-variant=outline]]:[&>input]:border-border has-[>[data-variant=outline]]:[&>input:focus-visible]:border-ring",
  variants: {
    orientation: {
      horizontal:
        '[&>[data-slot]:not(:has(~[data-slot]))]:rounded-e-4xl! [&>[data-slot]:not([popover])]:rounded-e-none [&>[data-slot]:not([popover]):not(:has(~[data-slot]:not([popover])))]:rounded-e-4xl! [&>[data-slot]~[data-slot]:not([popover])]:rounded-s-none [&>[data-slot]~[data-slot]:not([popover])]:border-s-0',
      vertical:
        'flex-col [&>[data-slot]:not(:has(~[data-slot]))]:rounded-b-4xl! [&>[data-slot]:not([popover])]:rounded-b-none [&>[data-slot]:not([popover]):not(:has(~[data-slot]:not([popover])))]:rounded-b-4xl! [&>[data-slot]~[data-slot]:not([popover])]:rounded-t-none [&>[data-slot]~[data-slot]:not([popover])]:border-t-0',
    },
  },
  defaultVariants: {
    orientation: 'horizontal',
  },
})

function ButtonGroup({
  className,
  orientation,
  ...props
}: React.ComponentProps<'div'> & VariantProps<typeof buttonGroupVariants>) {
  return (
    <div
      role="group"
      data-slot="button-group"
      data-orientation={orientation}
      className={cn(buttonGroupVariants({ orientation }), className)}
      {...props}
    />
  )
}

type ButtonGroupTextProps = React.ComponentProps<'div'> & { render?: RenderProp }

function ButtonGroupText({ className, render, ...props }: ButtonGroupTextProps) {
  return renderElement(
    'div',
    mergeProps(
      { 'data-slot': 'button-group-text' },
      {
        className: cn(
          "bg-muted flex items-center gap-2 rounded-4xl border px-2.5 text-sm font-medium [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
          className,
        ),
      },
      props,
    ),
    render,
  )
}

function ButtonGroupSeparator({
  className,
  orientation = 'vertical',
  ...props
}: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      data-slot="button-group-separator"
      orientation={orientation}
      className={cn(
        'bg-input relative self-stretch data-horizontal:mx-px data-horizontal:w-auto data-vertical:my-px data-vertical:h-auto',
        className,
      )}
      {...props}
    />
  )
}

export { ButtonGroup, ButtonGroupSeparator, ButtonGroupText, buttonGroupVariants }
