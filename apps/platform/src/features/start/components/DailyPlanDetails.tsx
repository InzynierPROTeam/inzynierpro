import type { DailyPlan } from '@inzpro/api-contracts/modules/daily-plan/responses'
import type { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { ratioToPercent } from '@inzpro/domain/common/percent'
import { calculateCompletionRatio } from '@inzpro/domain/common/progress'
import {
  examPassedDailyPlan,
  finalDaysDailyPlan,
  noMaterialDailyPlan,
  plannedDailyPlan,
  roundCompletedDailyPlan,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import { Button } from '@inzpro/ui/components/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { ItemGroup } from '@inzpro/ui/components/item'
import { Progress, ProgressLabel, ProgressValue } from '@inzpro/ui/components/progress'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { formatDate } from '@inzpro/utils/date'
import { Link } from '@tanstack/react-router'
import { Match } from 'effect'
import { BookX, CalendarDays, CalendarX, CircleCheck, Flag, Hourglass } from 'lucide-react'
import type React from 'react'
import { DetailItem, DetailItemSkeleton } from '~platform/components/DetailItem'

type ScheduledDailyPlan = Extract<DailyPlan, { daysUntilExam: unknown }>

type DailyPlanDetailsProps = { plan: DailyPlan }

export const DailyPlanDetails: React.FC<DailyPlanDetailsProps> = ({ plan }) =>
  Match.value(plan).pipe(
    Match.discriminatorsExhaustive('status')({
      [noMaterialDailyPlan]: () => <NoMaterialPlan />,
      [examPassedDailyPlan]: passed => <ExamPassedPlan examDate={passed.examDate} />,
      [roundCompletedDailyPlan]: completed => <RoundCompletedPlan plan={completed} />,
      [plannedDailyPlan]: scheduled => <ScheduledPlan plan={scheduled} />,
      [finalDaysDailyPlan]: scheduled => <ScheduledPlan plan={scheduled} />,
    }),
  )

type ScheduledPlanProps = { plan: ScheduledDailyPlan }

const ScheduledPlan: React.FC<ScheduledPlanProps> = ({ plan }) => {
  if (plan.daysUntilExam === 0) {
    return <ExamDayPlan plan={plan} />
  }

  const surplus = plan.completedQuestionCount - plan.targetQuestionCount

  return (
    <>
      <div className="flex flex-col gap-2">
        <Progress
          value={ratioToPercent(
            calculateCompletionRatio(plan.completedQuestionCount, plan.targetQuestionCount),
          )}
          size="sm"
        >
          <ProgressLabel>
            Pytania na dziś: {plan.completedQuestionCount} / {plan.targetQuestionCount}
          </ProgressLabel>
          <ProgressValue />
        </Progress>
        {surplus > 0 && <p className="text-sm font-medium">Ponad plan: +{surplus}</p>}
        {plan.status === finalDaysDailyPlan && (
          <p className="text-muted-foreground text-sm">
            Ostatni tydzień przed egzaminem. Rozkładamy pytania do dnia przed egzaminem.
          </p>
        )}
      </div>
      <PlanStats>
        <DaysUntilExamItem days={plan.daysUntilExam} />
        <DetailItem
          icon={<Flag />}
          label="Koniec materiału"
        >
          {formatDate(plan.targetDate)}
        </DetailItem>
        <DetailItem
          icon={<Hourglass />}
          label="Pytania do nadrobienia"
        >
          {plan.questionsBehindPace > 0 ? plan.questionsBehindPace : 'Jesteś na bieżąco z planem'}
        </DetailItem>
      </PlanStats>
    </>
  )
}

const RoundCompletedPlan: React.FC<ScheduledPlanProps> = ({ plan }) => (
  <>
    <p className="font-medium">Runda nauki ukończona. Od jutra planujemy kolejną rundę.</p>
    <PlanStats>
      <AnsweredTodayItem count={plan.completedQuestionCount} />
      <DaysUntilExamItem days={plan.daysUntilExam} />
    </PlanStats>
  </>
)

const ExamDayPlan: React.FC<ScheduledPlanProps> = ({ plan }) => (
  <>
    <p className="font-medium">Dziś egzamin. Powodzenia!</p>
    <PlanStats>
      <AnsweredTodayItem count={plan.completedQuestionCount} />
    </PlanStats>
  </>
)

type ExamPassedPlanProps = { examDate: UtcIsoDateTime }

const ExamPassedPlan: React.FC<ExamPassedPlanProps> = ({ examDate }) => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <CalendarX />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Termin egzaminu minął</EmptyTitle>
      <EmptyDescription>
        Egzamin był {formatDate(examDate)}. Zaktualizuj cel przygotowań, a zaplanujemy dalszą naukę.
      </EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button
        variant="outline"
        size="sm"
        nativeButton={false}
        render={<Link to="/profil/sciezki" />}
      >
        Zaktualizuj cel
      </Button>
    </EmptyContent>
  </Empty>
)

const NoMaterialPlan = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <BookX />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Brak materiału</EmptyTitle>
      <EmptyDescription>Na tej ścieżce nie ma jeszcze materiału do zaplanowania.</EmptyDescription>
    </EmptyHeader>
  </Empty>
)

type PlanStatsProps = { children: React.ReactNode }

const PlanStats: React.FC<PlanStatsProps> = ({ children }) => (
  <ItemGroup
    render={<ul />}
    className="grid @xl:grid-cols-3"
  >
    {children}
  </ItemGroup>
)

type DaysUntilExamItemProps = { days: number }

const DaysUntilExamItem: React.FC<DaysUntilExamItemProps> = ({ days }) => (
  <DetailItem
    icon={<CalendarDays />}
    label="Dni do egzaminu"
  >
    {days}
  </DetailItem>
)

type AnsweredTodayItemProps = { count: number }

const AnsweredTodayItem: React.FC<AnsweredTodayItemProps> = ({ count }) => (
  <DetailItem
    icon={<CircleCheck />}
    label="Odpowiedzi dziś"
  >
    {count}
  </DetailItem>
)

export const DailyPlanDetailsSkeleton = () => (
  <>
    <div
      aria-hidden
      className="flex flex-col gap-2"
    >
      <TextSkeleton
        size="sm"
        className="w-40"
      />
      <Skeleton className="h-2 w-full rounded-full" />
    </div>
    <PlanStats>
      <DetailItemSkeleton />
      <DetailItemSkeleton />
      <DetailItemSkeleton />
    </PlanStats>
  </>
)
