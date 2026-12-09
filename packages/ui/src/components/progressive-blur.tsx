// @license Adapted from Skiper UI skiper41 (https://skiper-ui.com/v1/skiper41); its free license requires attribution.
import type * as React from 'react'
import { tv, type VariantProps } from 'tailwind-variants'

const progressiveBlurVariants = tv({
  base: 'pointer-events-none absolute z-10 backdrop-blur-(--progressive-blur-amount) select-none [--progressive-blur-amount:4px] [--progressive-blur-color:var(--card)] [--progressive-blur-size:6rem]',
  variants: {
    position: {
      left: 'inset-y-0 left-0 w-(--progressive-blur-size) bg-linear-to-r from-(color:--progressive-blur-color) to-transparent mask-r-from-50%',
      right:
        'inset-y-0 right-0 w-(--progressive-blur-size) bg-linear-to-l from-(color:--progressive-blur-color) to-transparent mask-l-from-50%',
      top: 'inset-x-0 top-0 h-(--progressive-blur-size) bg-linear-to-b from-(color:--progressive-blur-color) to-transparent mask-b-from-50%',
      bottom:
        'inset-x-0 bottom-0 h-(--progressive-blur-size) bg-linear-to-t from-(color:--progressive-blur-color) to-transparent mask-t-from-50%',
    },
  },
})

type ProgressiveBlurProps = Omit<React.ComponentProps<'div'>, 'children'> &
  Required<VariantProps<typeof progressiveBlurVariants>>

function ProgressiveBlur({ position, className, ...props }: ProgressiveBlurProps) {
  return (
    <div
      aria-hidden
      data-slot="progressive-blur"
      className={progressiveBlurVariants({ position, className })}
      {...props}
    />
  )
}

export { ProgressiveBlur }
