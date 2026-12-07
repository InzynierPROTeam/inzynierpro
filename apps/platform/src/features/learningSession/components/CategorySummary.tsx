import { ratioToPercent } from '@inzpro/domain/common/percent'
import { calculateCompletionRatio } from '@inzpro/domain/common/progress'
import { CardContent, CardDescription, CardHeader, CardTitle } from '@inzpro/ui/components/card'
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
import { CircleCheck, ListChecks, TrendingUp } from 'lucide-react'
import type React from 'react'

type CategorySummaryProps = {
  title: string
  description: string
  completedQuestionCount: number
  availableQuestionCount: number
}

export const CategorySummary: React.FC<CategorySummaryProps> = ({
  title,
  description,
  completedQuestionCount,
  availableQuestionCount,
}) => (
  <>
    <CardHeader>
      <CardTitle>
        <h1>{title}</h1>
      </CardTitle>
      <CardDescription>{description}</CardDescription>
    </CardHeader>
    <CardContent className="mt-auto">
      <ItemGroup
        render={<dl />}
        className="flex-row gap-3 @max-md:flex-col"
      >
        <SummaryStat
          icon={<CircleCheck />}
          label="Ukończone"
        >
          {completedQuestionCount}
        </SummaryStat>
        <SummaryStat
          icon={<ListChecks />}
          label="Wszystkie"
        >
          {availableQuestionCount}
        </SummaryStat>
        <SummaryStat
          icon={<TrendingUp />}
          label="Postęp"
        >
          {ratioToPercent(calculateCompletionRatio(completedQuestionCount, availableQuestionCount))}
          %
        </SummaryStat>
      </ItemGroup>
    </CardContent>
  </>
)

type SummaryStatProps = {
  icon: React.ReactNode
  label: string
  children: React.ReactNode
}

const SummaryStat: React.FC<SummaryStatProps> = ({ icon, label, children }) => (
  <Item
    variant="transparent"
    size="sm"
    className="flex-1 flex-nowrap p-0"
  >
    <ItemMedia>
      <IconWrapper
        variant="muted"
        size="sm"
      >
        {icon}
      </IconWrapper>
    </ItemMedia>
    <ItemContent className="gap-0.5">
      <ItemDescription render={<dt />}>{label}</ItemDescription>
      <ItemTitle
        render={<dd />}
        className="font-semibold tabular-nums"
      >
        {children}
      </ItemTitle>
    </ItemContent>
  </Item>
)

export const CategorySummarySkeleton = () => (
  <>
    <CardHeader>
      <TextSkeleton
        size="base"
        className="w-24"
      />
      <TextSkeleton
        size="sm"
        className="max-w-md"
      />
    </CardHeader>
    <CardContent className="mt-auto">
      <ItemGroup
        aria-hidden
        className="flex-row gap-3 @max-md:flex-col"
      >
        <SummaryStatSkeleton />
        <SummaryStatSkeleton />
        <SummaryStatSkeleton />
      </ItemGroup>
    </CardContent>
  </>
)

const SummaryStatSkeleton = () => (
  <Item
    variant="transparent"
    size="sm"
    className="flex-1 flex-nowrap p-0"
  >
    <ItemMedia>
      <Skeleton className="size-8 rounded-full" />
    </ItemMedia>
    <ItemContent className="gap-0.5">
      <TextSkeleton
        size="sm"
        className="w-20"
      />
      <TextSkeleton
        size="sm"
        className="w-10"
      />
    </ItemContent>
  </Item>
)
