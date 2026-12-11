import type { DailyPlan } from '@inzpro/api-contracts/modules/daily-plan/responses'
import type { UserQualificationPath } from '@inzpro/api-contracts/modules/preparation/responses'
import { ratioToPercent } from '@inzpro/domain/common/percent'
import { calculateCompletionRatio } from '@inzpro/domain/common/progress'
import {
  examPassedDailyPlan,
  finalDaysDailyPlan,
  noMaterialDailyPlan,
  plannedDailyPlan,
  roundCompletedDailyPlan,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  bothExamAccess,
  oralExamAccess,
  writtenExamAccess,
} from '@inzpro/domain/modules/preparation/exam-access'
import { oralDailyPlanQueryOptions } from '@inzpro/queries/modules/oral-study/queries'
import { dailyPlanQueryOptions } from '@inzpro/queries/modules/written-study/queries'
import { CardContent } from '@inzpro/ui/components/card'
import { Progress, ProgressLabel } from '@inzpro/ui/components/progress'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { hasExamAccess } from '@inzpro/utils/exam-access'
import { useSuspenseQueries } from '@tanstack/react-query'
import type React from 'react'
import { SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { StartLinkTile } from './StartLinkTile'

export const DailyGoalTile = () => (
  <StartLinkTile
    title="Cel dzienny"
    heading="h2"
    background="gradient-brand-blue-light"
    to="/cel-dzienny"
    className="col-span-3 @max-3xl:col-span-6 @max-xs:col-span-full"
  >
    <CardContent className="flex flex-col gap-3">
      <SuspenseQueryWrapper
        fallback={<DailyGoalProgressSkeleton />}
        errorFallback={() => <DailyGoalProgressError />}
      >
        <DailyGoalProgress />
      </SuspenseQueryWrapper>
    </CardContent>
  </StartLinkTile>
)

const examPartPlanQueries = (path: UserQualificationPath, userId: UserId) => {
  const req = { params: { qualificationPathId: path.id } }

  return [
    ...(hasExamAccess(path.accessScope, writtenExamAccess)
      ? [{ label: 'Pisemny', options: dailyPlanQueryOptions(apiHttpClient, userId, req) }]
      : []),
    ...(hasExamAccess(path.accessScope, oralExamAccess)
      ? [{ label: 'Ustny', options: oralDailyPlanQueryOptions(apiHttpClient, userId, req) }]
      : []),
  ]
}

const DailyGoalProgress = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const parts = examPartPlanQueries(selectedPath, user.id)
  const results = useSuspenseQueries({ queries: parts.map(part => part.options) })

  const upcoming = parts.flatMap((part, index) => {
    const plan: DailyPlan | undefined = results[index]?.data

    return plan === undefined || plan.status === examPassedDailyPlan
      ? []
      : [{ label: part.label, plan }]
  })

  if (upcoming.length === 0) {
    return <p className="text-sm font-semibold">Zaktualizuj cel przygotowań</p>
  }

  if (selectedPath.accessScope !== bothExamAccess) {
    return upcoming.map(({ label, plan }) => (
      <PlanProgress
        key={label}
        plan={plan}
      />
    ))
  }

  return upcoming.map(({ label, plan }) => (
    <ExamPartPlanProgress
      key={label}
      label={label}
      plan={plan}
    />
  ))
}

const DailyGoalProgressError = () => <p className="text-sm font-semibold">Błąd wczytywania</p>

type InProgressDailyPlan = Extract<DailyPlan, { daysUntilExam: unknown }>

const isInProgress = (plan: DailyPlan): plan is InProgressDailyPlan =>
  (plan.status === plannedDailyPlan || plan.status === finalDaysDailyPlan) && plan.daysUntilExam > 0

const planStatusText = (plan: DailyPlan) => {
  if (plan.status === noMaterialDailyPlan) {
    return 'Brak materiału do zaplanowania'
  }

  if (plan.status === roundCompletedDailyPlan) {
    return 'Runda nauki ukończona'
  }

  return 'Dziś egzamin. Powodzenia!'
}

const planCompletion = (plan: InProgressDailyPlan) =>
  ratioToPercent(calculateCompletionRatio(plan.completedQuestionCount, plan.targetQuestionCount))

const planCount = (plan: InProgressDailyPlan) =>
  `${Math.min(plan.completedQuestionCount, plan.targetQuestionCount)} / ${plan.targetQuestionCount}`

type PlanProgressProps = { plan: DailyPlan }

const PlanProgress: React.FC<PlanProgressProps> = ({ plan }) => {
  if (!isInProgress(plan)) {
    return <p className="text-sm font-semibold">{planStatusText(plan)}</p>
  }

  return (
    <Progress
      variant="primary-foreground"
      size="sm"
      value={planCompletion(plan)}
    >
      <ProgressLabel className="text-lg font-semibold tabular-nums">
        {planCount(plan)}
      </ProgressLabel>
    </Progress>
  )
}

type ExamPartPlanProgressProps = { label: string; plan: DailyPlan }

const ExamPartPlanProgress: React.FC<ExamPartPlanProgressProps> = ({ label, plan }) => {
  if (!isInProgress(plan)) {
    return (
      <p className="flex flex-col text-sm">
        <span className="text-current/70">{label}</span>
        <span className="font-semibold">{planStatusText(plan)}</span>
      </p>
    )
  }

  return (
    <Progress
      variant="primary-foreground"
      size="xs"
      value={planCompletion(plan)}
      className="gap-0.5"
    >
      <ProgressLabel className="text-current/70">{label}</ProgressLabel>
      <span className="ms-auto text-xs font-semibold tabular-nums">{planCount(plan)}</span>
    </Progress>
  )
}

const DailyGoalProgressSkeleton = () => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()

  if (selectedPath.accessScope !== bothExamAccess) {
    return (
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
  }

  return [writtenExamAccess, oralExamAccess].map(part => (
    <div
      key={part}
      className="flex flex-col gap-0.5"
    >
      <div className="flex items-center justify-between">
        <TextSkeleton
          size="xs"
          className="w-16"
          variant="primary-foreground"
        />
        <TextSkeleton
          size="xs"
          className="w-8"
          variant="primary-foreground"
        />
      </div>
      <Skeleton
        variant="primary-foreground"
        className="h-1 w-full rounded-full"
      />
    </div>
  ))
}
