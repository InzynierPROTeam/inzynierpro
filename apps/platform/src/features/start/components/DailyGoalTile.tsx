import type { DailyPlan } from '@inzpro/api-contracts/modules/daily-plan/responses'
import { ratioToPercent } from '@inzpro/domain/common/percent'
import { calculateCompletionRatio } from '@inzpro/domain/common/progress'
import {
  examPassedDailyPlan,
  noMaterialDailyPlan,
  roundCompletedDailyPlan,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import { oralExamAccess, writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { oralDailyPlanQueryOptions } from '@inzpro/queries/modules/oral-study/queries'
import { dailyPlanQueryOptions } from '@inzpro/queries/modules/written-study/queries'
import { CardContent } from '@inzpro/ui/components/card'
import { Progress, ProgressLabel } from '@inzpro/ui/components/progress'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { hasExamAccess } from '@inzpro/utils/exam-access'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { StartLinkTile } from './StartLinkTile'

export const DailyGoalTile = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const req = { params: { qualificationPathId: selectedPath.id } }
  const hasOral = hasExamAccess(selectedPath.accessScope, oralExamAccess)

  return (
    <StartLinkTile
      title="Cel dzienny"
      gradient="blue-light"
      to="/cel-dzienny"
    >
      <CardContent className="flex flex-col gap-1">
        <SuspenseQueryWrapper
          fallback={<DailyGoalSkeleton />}
          errorFallback={() => null}
        >
          {hasExamAccess(selectedPath.accessScope, writtenExamAccess) ? (
            <SuspenseQuery
              options={dailyPlanQueryOptions(apiHttpClient, user.id, req)}
              isDataEmpty={() => false}
            >
              {plan => (
                <>
                  {hasOral && (
                    <SuspenseQuery
                      options={oralDailyPlanQueryOptions(apiHttpClient, user.id, req)}
                      isDataEmpty={oralPlan => countsOf(oralPlan) === null}
                      noDataFallback={null}
                    >
                      {oralPlan => <OralGoalLine plan={oralPlan} />}
                    </SuspenseQuery>
                  )}
                  <DailyGoalProgress plan={plan} />
                </>
              )}
            </SuspenseQuery>
          ) : (
            <SuspenseQuery
              options={oralDailyPlanQueryOptions(apiHttpClient, user.id, req)}
              isDataEmpty={() => false}
            >
              {plan => <DailyGoalProgress plan={plan} />}
            </SuspenseQuery>
          )}
        </SuspenseQueryWrapper>
      </CardContent>
    </StartLinkTile>
  )
}

const countsOf = (plan: DailyPlan) =>
  plan.status === noMaterialDailyPlan ||
  plan.status === examPassedDailyPlan ||
  plan.status === roundCompletedDailyPlan
    ? null
    : {
        completed: Math.min(plan.completedQuestionCount, plan.targetQuestionCount),
        target: plan.targetQuestionCount,
      }

type DailyGoalPlanProps = { plan: DailyPlan }

const OralGoalLine: React.FC<DailyGoalPlanProps> = ({ plan }) => {
  const counts = countsOf(plan)

  return counts === null ? null : (
    <p className="text-xs font-medium text-current/60">
      Ustny: {counts.completed} / {counts.target}
    </p>
  )
}

const DailyGoalProgress: React.FC<DailyGoalPlanProps> = ({ plan }) => {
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

const DailyGoalSkeleton = () => (
  <div className="flex flex-col gap-2">
    <Skeleton className="bg-background/25 h-8 w-24" />
    <Skeleton className="bg-background/25 h-2 w-full rounded-full" />
  </div>
)
