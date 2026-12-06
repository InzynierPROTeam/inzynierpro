import { tv, type VariantProps } from 'tailwind-variants'

const skeletonVariants = tv({
  base: 'animate-pulse rounded-2xl',
  variants: {
    variant: {
      default: 'bg-muted',
      'primary-foreground': 'bg-primary-foreground/25',
    },
  },
  defaultVariants: { variant: 'default' },
})

type SkeletonProps = React.ComponentProps<'div'> & VariantProps<typeof skeletonVariants>

function Skeleton({ className, variant, ...props }: SkeletonProps) {
  return (
    <div
      data-slot="skeleton"
      className={skeletonVariants({ variant, className })}
      {...props}
    />
  )
}

export { Skeleton, skeletonVariants }

export type { SkeletonProps }
