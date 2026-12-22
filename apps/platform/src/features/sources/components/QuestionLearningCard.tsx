import type { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { useCurrentTime } from '@inzpro/react-utils/current-time'
import { Card, CardContent, CardHeader } from '@inzpro/ui/components/card'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { formatDate } from '@inzpro/utils/date'
import { CalendarClock, History } from 'lucide-react'
import type { ReactNode } from 'react'

type QuestionLearningCardProps = {
  stats: ReactNode
  lastAttempt: { answeredAt: UtcIsoDateTime; result: ReactNode } | null
  hasEarlierAttempts: boolean
  reviewAvailableAt: UtcIsoDateTime | null
}

export const QuestionLearningCard = ({
  stats,
  lastAttempt,
  hasEarlierAttempts,
  reviewAvailableAt,
}: QuestionLearningCardProps) => (
  <Card>
    <CardHeader>
      <h2 className="font-semibold">Twoja nauka</h2>
    </CardHeader>
    <CardContent>
      {lastAttempt === null ? (
        <p className="text-muted-foreground text-sm">
          {hasEarlierAttempts ? 'Brak prób dla tej wersji' : 'Brak prób na tej ścieżce'}
        </p>
      ) : (
        <ItemGroup
          render={<ul />}
          className="grid gap-4 @lg:grid-cols-3"
        >
          {stats}
          <QuestionLearningMetric
            icon={<History />}
            label="Ostatnia próba"
          >
            {lastAttempt.result} ·{' '}
            <time dateTime={lastAttempt.answeredAt}>{formatDate(lastAttempt.answeredAt)}</time>
          </QuestionLearningMetric>
          <QuestionLearningMetric
            icon={<CalendarClock />}
            label="Powtórka"
          >
            <ReviewAvailability availableAt={reviewAvailableAt} />
          </QuestionLearningMetric>
        </ItemGroup>
      )}
    </CardContent>
  </Card>
)

type QuestionLearningMetricProps = { icon: ReactNode; label: string; children: ReactNode }

export const QuestionLearningMetric = ({ icon, label, children }: QuestionLearningMetricProps) => (
  <Item
    render={<li />}
    variant="transparent"
    size="sm"
    className="min-w-0 flex-nowrap p-0"
  >
    <ItemMedia aria-hidden>
      <IconWrapper
        variant="muted"
        size="sm"
      >
        {icon}
      </IconWrapper>
    </ItemMedia>
    <ItemContent className="gap-0.5">
      <ItemTitle className="font-semibold">{label}</ItemTitle>
      <ItemDescription className="line-clamp-none tabular-nums">{children}</ItemDescription>
    </ItemContent>
  </Item>
)

type ReviewAvailabilityProps = { availableAt: UtcIsoDateTime | null }

const ReviewAvailability = ({ availableAt }: ReviewAvailabilityProps) => {
  const now = useCurrentTime()

  if (availableAt === null) {
    return 'Brak zaplanowanej powtórki'
  }

  return availableAt <= now ? (
    'Gotowe do powtórki'
  ) : (
    <time dateTime={availableAt}>{formatDate(availableAt)}</time>
  )
}

export const QuestionLearningCardSkeleton = () => (
  <Card>
    <CardHeader>
      <h2 className="font-semibold">Twoja nauka</h2>
    </CardHeader>
    <CardContent>
      <ItemGroup
        aria-hidden
        className="grid gap-4 @lg:grid-cols-3"
      >
        <QuestionLearningMetricSkeleton />
        <QuestionLearningMetricSkeleton />
        <QuestionLearningMetricSkeleton />
      </ItemGroup>
    </CardContent>
  </Card>
)

const QuestionLearningMetricSkeleton = () => (
  <Item
    variant="transparent"
    size="sm"
    className="min-w-0 flex-nowrap p-0"
  >
    <ItemMedia>
      <Skeleton className="size-8 rounded-full" />
    </ItemMedia>
    <ItemContent className="gap-0.5">
      <TextSkeleton className="w-20" />
      <TextSkeleton className="max-w-36" />
    </ItemContent>
  </Item>
)
