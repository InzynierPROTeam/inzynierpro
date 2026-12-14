import { buttonVariants } from '@inzpro/ui/components/button'
import { ProgressSkeleton } from '@inzpro/ui/components/progress'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { createLink } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type React from 'react'
import { cn, cx } from 'tailwind-variants'
import { LayoutHeaderPortal } from '~platform/components/LayoutHeaderPortal'

const previousDirection = 'previous'

export const SessionHeader: React.FC<React.ComponentProps<'header'>> = ({
  className,
  ...props
}) => (
  <header
    className={cn('flex flex-col gap-4 max-sm:gap-2', className)}
    {...props}
  />
)

export const SessionHeaderNav: React.FC<React.ComponentProps<'nav'>> = ({
  className,
  ...props
}) => (
  <nav
    className={cn('flex items-center gap-6', className)}
    {...props}
  />
)

export const SessionHeaderTitle: React.FC<React.ComponentProps<'h1'>> = ({
  className,
  ...props
}) => (
  <h1
    className={cn(
      'order-2 text-center text-2xl font-bold max-md:text-xl max-sm:text-lg',
      className,
    )}
    {...props}
  />
)

export const SessionHeaderPrevious: React.FC<React.ComponentProps<'div'>> = ({
  className,
  ...props
}) => (
  <div
    className={cn('order-1 flex flex-1 justify-end', className)}
    {...props}
  />
)

export const SessionHeaderNext: React.FC<React.ComponentProps<'div'>> = ({
  className,
  ...props
}) => (
  <div
    className={cn('order-3 flex flex-1 justify-start', className)}
    {...props}
  />
)

type SessionHeaderPinnedProps = React.ComponentProps<'div'> & { isShown: boolean }

export const SessionHeaderPinned: React.FC<SessionHeaderPinnedProps> = ({
  isShown,
  className,
  children,
  ...props
}) => (
  <LayoutHeaderPortal>
    <div
      inert={!isShown}
      className={cx(
        'bg-primary/5 ease-out-strong absolute inset-x-[calc(--spacing(8)+var(--radius-3xl))] top-0 rounded-b-2xl px-4 pt-1 pb-2 backdrop-blur-lg transition-[opacity,translate] duration-180 motion-reduce:transition-none max-md:inset-x-[calc(--spacing(6)+var(--radius-3xl))] max-sm:inset-x-[calc(--spacing(4)+var(--radius-3xl))] lg:hidden',
        !isShown && 'pointer-events-none -translate-y-5 opacity-0',
        className,
      )}
      {...props}
    >
      <div className="grid grid-cols-[100px_1fr_100px] items-center gap-4 max-md:grid-cols-[20px_1fr_20px]">
        {children}
      </div>
    </div>
  </LayoutHeaderPortal>
)

export const SessionHeaderPinnedTitle: React.FC<React.ComponentProps<'p'>> = ({
  className,
  ...props
}) => (
  <p
    className={cn(
      'order-2 place-self-center text-center text-lg font-bold max-md:text-sm',
      className,
    )}
    {...props}
  />
)

export const SessionHeaderPinnedPrevious: React.FC<React.ComponentProps<'div'>> = ({
  className,
  ...props
}) => (
  <div
    className={cn('order-1 flex', className)}
    {...props}
  />
)

export const SessionHeaderPinnedNext: React.FC<React.ComponentProps<'div'>> = ({
  className,
  ...props
}) => (
  <div
    className={cn('order-3 flex justify-end', className)}
    {...props}
  />
)

type SessionPinnedTraverseAnchorProps = React.ComponentProps<'a'> & {
  direction: 'previous' | 'next'
}

const SessionPinnedTraverseAnchor: React.FC<SessionPinnedTraverseAnchorProps> = ({
  direction,
  className,
  ...props
}) => (
  <a
    className={cn(
      'text-foreground/50 hover:text-foreground/70 flex items-center gap-1 transition-colors',
      className,
    )}
    {...props}
  >
    {direction === previousDirection ? (
      <>
        <ChevronLeft className="size-5 shrink-0" />
        <span className="text-sm leading-none max-md:sr-only">Poprzednie</span>
      </>
    ) : (
      <>
        <span className="text-sm leading-none max-md:sr-only">Następne</span>
        <ChevronRight className="size-5 shrink-0" />
      </>
    )}
  </a>
)

export const SessionPinnedTraverseLink = createLink(SessionPinnedTraverseAnchor)

type SessionTraverseAnchorProps = React.ComponentProps<'a'> & {
  direction: 'previous' | 'next'
}

const SessionTraverseAnchor: React.FC<SessionTraverseAnchorProps> = ({
  direction,
  className,
  ...props
}) => (
  <a
    className={buttonVariants({ variant: 'ghost', size: 'icon-md', className })}
    {...props}
  >
    {direction === previousDirection ? (
      <>
        <ChevronLeft className="size-4 shrink-0" />
        <span className="sr-only">Poprzednie</span>
      </>
    ) : (
      <>
        <span className="sr-only">Następne</span>
        <ChevronRight className="size-4 shrink-0" />
      </>
    )}
  </a>
)

export const SessionTraverseLink = createLink(SessionTraverseAnchor)

export const SessionHeaderSkeleton: React.FC = () => (
  <div className="flex flex-col gap-4 max-sm:gap-2">
    <TextSkeleton
      size="2xl"
      className="w-40 self-center"
    />
    <div className="flex flex-col gap-3">
      <div className="flex justify-between">
        <TextSkeleton
          size="sm"
          className="w-36"
        />
        <TextSkeleton
          size="sm"
          className="w-10"
        />
      </div>
      <ProgressSkeleton size="sm" />
    </div>
  </div>
)
