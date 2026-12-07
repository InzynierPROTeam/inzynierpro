import { oralCategoryQueryOptions } from '@inzpro/queries/modules/oral-study/queries'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import {
  CategorySummary,
  CategorySummarySkeleton,
} from '~platform/features/learningSession/components/CategorySummary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { oralCategoryRouteApi } from '../utils'

export const OralCategorySummaryContent = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { id } = oralCategoryRouteApi.useParams()

  return (
    <SuspenseQueryWrapper fallback={<CategorySummarySkeleton />}>
      <SuspenseQuery
        options={oralCategoryQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id, categoryId: id },
        })}
        isDataEmpty={() => false}
      >
        {({ category }) => (
          <CategorySummary
            title={category.name}
            description="Pytania do egzaminu ustnego"
            completedQuestionCount={category.completedQuestionCount}
            availableQuestionCount={category.availableQuestionCount}
          />
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
