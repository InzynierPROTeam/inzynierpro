import type { DailyPlan } from '@inzpro/api-contracts/modules/daily-plan/responses'
import { ratioToPercent } from '@inzpro/domain/common/percent'
import { calculateCompletionRatio } from '@inzpro/domain/common/progress'
import {
  examPassedDailyPlan,
  noMaterialDailyPlan,
  roundCompletedDailyPlan,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { oralDailyPlanQueryOptions } from '@inzpro/queries/modules/oral-study/queries'
import { dailyPlanQueryOptions } from '@inzpro/queries/modules/written-study/queries'
import { CardContent } from '@inzpro/ui/components/card'
import { Progress, ProgressLabel } from '@inzpro/ui/components/progress'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { hasExamAccess } from '@inzpro/utils/exam-access'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { StartLinkTile } from './StartLinkTile'

export const DailyGoalTile = () => (
  <StartLinkTile
    title="Cel dzienny"
    background="gradient-brand-blue-light"
    to="/cel-dzienny"
  >
    <CardContent className="flex flex-col gap-1">
      <DailyGoalProgress />
    </CardContent>
  </StartLinkTile>
)

const DailyGoalProgress = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const req = { params: { qualificationPathId: selectedPath.id } }

  return (
    <SuspenseQueryWrapper
      fallback={<DailyGoalProgressSkeleton />}
      errorFallback={() => <DailyGoalProgressError />}
    >
      {hasExamAccess(selectedPath.accessScope, writtenExamAccess) ? (
        <SuspenseQuery
          options={dailyPlanQueryOptions(apiHttpClient, user.id, req)}
          isDataEmpty={() => false}
        >
          {plan => <PlanProgress plan={plan} />}
        </SuspenseQuery>
      ) : (
        <SuspenseQuery
          options={oralDailyPlanQueryOptions(apiHttpClient, user.id, req)}
          isDataEmpty={() => false}
        >
          {plan => <PlanProgress plan={plan} />}
        </SuspenseQuery>
      )}
    </SuspenseQueryWrapper>
  )
}

const DailyGoalProgressError = () => <p className="text-sm font-semibold">Błąd wczytywania</p>

type PlanProgressProps = { plan: DailyPlan }

const PlanProgress: React.FC<PlanProgressProps> = ({ plan }) => {
  if (plan.status === noMaterialDailyPlan) {
    return <p className="text-sm font-semibold">Brak materiału do zaplanowania</p>
  }

  if (plan.status === examPassedDailyPlan) {
    return <p className="text-sm font-semibold">Zaktualizuj cel przygotowań</p>
  }

  if (plan.status === roundCompletedDailyPlan) {
    return <p className="text-sm font-semibold">Runda nauki ukończona</p>
  }

  if (plan.daysUntilExam === 0) {
    return <p className="text-sm font-semibold">Dziś egzamin. Powodzenia!</p>
  }

  return (
    <Progress
      variant="primary-foreground"
      size="sm"
      value={ratioToPercent(
        calculateCompletionRatio(plan.completedQuestionCount, plan.targetQuestionCount),
      )}
    >
      <ProgressLabel className="text-lg font-semibold tabular-nums">
        {Math.min(plan.completedQuestionCount, plan.targetQuestionCount)} /{' '}
        {plan.targetQuestionCount}
      </ProgressLabel>
    </Progress>
  )
}

const DailyGoalProgressSkeleton = () => (
  <div className="flex flex-col gap-2">
    <TextSkeleton
      size="lg"
      className="w-16"
      variant="primary-foreground"
    />
    <Skeleton
      variant="primary-foreground"
      className="h-2 w-full rounded-full"
    />
  </div>
)
