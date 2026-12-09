import {
  Progress as ProgressPrimitive,
  ProgressIndicator,
  ProgressLabel as ProgressLabelPrimitive,
  ProgressTrack,
  ProgressValue as ProgressValuePrimitive,
} from '@ui-sdk/react/progress'
import type * as React from 'react'
import { cn, tv, type VariantProps } from 'tailwind-variants'

import { Skeleton } from './skeleton.js'

const progressVariants = tv({
  slots: {
    root: 'group/progress flex flex-wrap',
    track: 'relative flex w-full items-center overflow-x-hidden rounded-full',
    indicator: 'h-full transition-all',
  },
  variants: {
    variant: {
      muted: { track: 'bg-muted', indicator: 'bg-primary' },
      primary: { track: 'bg-primary/15', indicator: 'bg-primary' },
      gradient: {
        track: 'bg-primary/15',
        indicator: 'from-primary bg-linear-to-r to-brand-indigo',
      },
      success: { track: 'bg-success/15', indicator: 'bg-success' },
      foreground: { track: 'bg-foreground/10', indicator: 'bg-foreground' },
      'primary-foreground': {
        track: 'bg-primary-foreground/25',
        indicator: 'bg-primary-foreground',
      },
    },
    size: {
      xs: { root: 'gap-1.5', track: 'h-1' },
      sm: { root: 'gap-2', track: 'h-2' },
      md: { root: 'gap-2.5', track: 'h-3' },
      lg: { root: 'gap-3', track: 'h-4' },
    },
  },
  defaultVariants: { variant: 'muted', size: 'md' },
})

type ProgressVariants = VariantProps<typeof progressVariants>

type ProgressProps = Omit<
  React.ComponentProps<typeof ProgressPrimitive>,
  'className' | 'children'
> &
  ProgressVariants & { className?: string; children?: React.ReactNode }

function Progress({ className, children, variant, size = 'md', ...props }: ProgressProps) {
  const styles = progressVariants({ variant, size })

  return (
    <ProgressPrimitive
      data-size={size}
      data-variant={variant}
      className={styles.root({ className })}
      {...props}
    >
      {children}
      <ProgressTrack className={styles.track()}>
        <ProgressIndicator className={styles.indicator()} />
      </ProgressTrack>
    </ProgressPrimitive>
  )
}

const progressTextSizes =
  'text-sm group-data-[size=lg]/progress:text-base group-data-[size=xs]/progress:text-xs'

function ProgressLabel({
  className,
  ...props
}: React.ComponentProps<typeof ProgressLabelPrimitive>) {
  return (
    <ProgressLabelPrimitive
      className={cn('font-medium', progressTextSizes, className)}
      {...props}
    />
  )
}

function ProgressValue({
  className,
  ...props
}: React.ComponentProps<typeof ProgressValuePrimitive>) {
  return (
    <ProgressValuePrimitive
      className={cn(
        'text-muted-foreground group-data-[variant=primary-foreground]/progress:text-primary-foreground/80 ms-auto tabular-nums',
        progressTextSizes,
        className,
      )}
      {...props}
    />
  )
}

type ProgressSkeletonProps = React.ComponentProps<'div'> & Pick<ProgressVariants, 'size'>

function ProgressSkeleton({ className, size, ...props }: ProgressSkeletonProps) {
  return (
    <Skeleton
      data-slot="progress-skeleton"
      className={progressVariants({ size }).track({ className })}
      {...props}
    />
  )
}

export { Progress, ProgressLabel, ProgressValue, ProgressSkeleton, progressVariants }
