import { Skeleton } from '@inzpro/ui/components/skeleton'
import type React from 'react'

type QuestionDetailsHeaderProps = {
  label: string
  badge?: React.ReactNode
  actions: React.ReactNode
}

export const QuestionDetailsHeader: React.FC<QuestionDetailsHeaderProps> = ({
  label,
  badge,
  actions,
}) => (
  <header className="flex flex-wrap items-center justify-between gap-4">
    <div className="flex flex-wrap items-center gap-2">
      <p className="text-muted-foreground text-sm">{label}</p>
      {badge}
    </div>
    {actions}
  </header>
)

type QuestionDetailsHeaderSkeletonProps = { label: string }

export const QuestionDetailsHeaderSkeleton: React.FC<QuestionDetailsHeaderSkeletonProps> = ({
  label,
}) => (
  <div
    aria-hidden
    className="flex flex-wrap items-center justify-between gap-4"
  >
    <p className="text-muted-foreground text-sm">{label}</p>
    <div className="flex shrink-0 gap-2">
      <Skeleton className="size-8 rounded-full" />
      <Skeleton className="size-8 rounded-full" />
      <Skeleton className="size-8 rounded-full" />
    </div>
  </div>
)
