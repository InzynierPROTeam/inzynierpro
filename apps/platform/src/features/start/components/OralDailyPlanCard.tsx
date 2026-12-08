import type { OralReviewPreview } from '@inzpro/api-contracts/modules/oral-study/responses'
import { examPassedDailyPlan } from '@inzpro/domain/modules/daily-plan/daily-plan'
import {
  oralDailyPlanQueryOptions,
  oralReviewPreviewQueryOptions,
} from '@inzpro/queries/modules/oral-study/queries'
import { CardAction, CardContent, CardDescription } from '@inzpro/ui/components/card'
import { Link } from '@tanstack/react-router'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { planPreferenceDescription } from '../utils'
import { ApproximateOralExamPassedPlan } from './ApproximateOralExamPassedPlan'
import { DailyPlanCard, DailyPlanHeaderSkeleton } from './DailyPlanCard'
import { DailyPlanDetails, DailyPlanDetailsSkeleton, GoalExamPassedPlan } from './DailyPlanDetails'
import { DueReviewsFooter } from './DueReviewsFooter'
import { OralDailyPlanSettings } from './OralDailyPlanSettings'

const dueReviewCount = (preview: OralReviewPreview | null) => preview?.dueQuestionCount ?? 0

export const OralDailyPlanCard = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const params = { qualificationPathId: selectedPath.id }
  const planOptions = oralDailyPlanQueryOptions(apiHttpClient, user.id, { params })

  return (
    <DailyPlanCard
      titleId="oral-daily-plan-title"
      title="Egzamin ustny"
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
                    <OralDailyPlanSettings plan={plan} />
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
                examPassed={examDate =>
                  selectedPath.goal.oralExamDate === null ? (
                    <ApproximateOralExamPassedPlan examDate={examDate} />
                  ) : (
                    <GoalExamPassedPlan examDate={examDate} />
                  )
                }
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
            ...oralReviewPreviewQueryOptions(apiHttpClient, user.id, { params, query: {} }),
            select: dueReviewCount,
          }}
          isDataEmpty={count => count === 0}
          noDataFallback={null}
        >
          {count => (
            <DueReviewsFooter
              count={count}
              link={<Link to="/ustny/powtorka" />}
            />
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </DailyPlanCard>
  )
}
