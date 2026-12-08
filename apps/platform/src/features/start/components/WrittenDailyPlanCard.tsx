import type { ReviewPreview } from '@inzpro/api-contracts/modules/written-study/responses'
import { examPassedDailyPlan } from '@inzpro/domain/modules/daily-plan/daily-plan'
import {
  dailyPlanQueryOptions,
  reviewPreviewQueryOptions,
} from '@inzpro/queries/modules/written-study/queries'
import { CardAction, CardContent, CardDescription } from '@inzpro/ui/components/card'
import { Link } from '@tanstack/react-router'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { planPreferenceDescription } from '../utils'
import { DailyPlanCard, DailyPlanHeaderSkeleton } from './DailyPlanCard'
import { DailyPlanDetails, DailyPlanDetailsSkeleton, GoalExamPassedPlan } from './DailyPlanDetails'
import { DueReviewsFooter } from './DueReviewsFooter'
import { WrittenDailyPlanSettings } from './WrittenDailyPlanSettings'

const dueReviewCount = (preview: ReviewPreview | null) => preview?.dueQuestionCount ?? 0

export const WrittenDailyPlanCard = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const params = { qualificationPathId: selectedPath.id }
  const planOptions = dailyPlanQueryOptions(apiHttpClient, user.id, { params })

  return (
    <DailyPlanCard
      titleId="written-daily-plan-title"
      title="Egzamin pisemny"
      header={
        <SuspenseQueryWrapper
          fallback={<DailyPlanHeaderSkeleton />}
          errorFallback={() => null}
        >
          <SuspenseQuery
            options={planOptions}
            isDataEmpty={() => false}
          >
            {plan => (
              <>
                <CardDescription>{planPreferenceDescription(plan.settings)}</CardDescription>
                {plan.status !== examPassedDailyPlan && (
                  <CardAction>
                    <WrittenDailyPlanSettings plan={plan} />
                  </CardAction>
                )}
              </>
            )}
          </SuspenseQuery>
        </SuspenseQueryWrapper>
      }
    >
      <CardContent className="flex flex-col gap-6">
        <SuspenseQueryWrapper fallback={<DailyPlanDetailsSkeleton />}>
          <SuspenseQuery
            options={planOptions}
            isDataEmpty={() => false}
          >
            {plan => (
              <DailyPlanDetails
                plan={plan}
                examPassed={examDate => <GoalExamPassedPlan examDate={examDate} />}
              />
            )}
          </SuspenseQuery>
        </SuspenseQueryWrapper>
      </CardContent>
      <SuspenseQueryWrapper
        fallback={null}
        errorFallback={() => null}
      >
        <SuspenseQuery
          options={{
            ...reviewPreviewQueryOptions(apiHttpClient, user.id, { params, query: {} }),
            select: dueReviewCount,
          }}
          isDataEmpty={count => count === 0}
          noDataFallback={null}
        >
          {count => (
            <DueReviewsFooter
              count={count}
              link={<Link to="/pisemny/powtorka" />}
            />
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </DailyPlanCard>
  )
}
