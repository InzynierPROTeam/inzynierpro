import { documentQueryOptions } from '@inzpro/queries/modules/written-study/queries'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import {
  CategorySummary,
  CategorySummarySkeleton,
} from '~platform/features/learningSession/components/CategorySummary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { categoryRouteApi } from '../utils'

export const CategorySummaryContent = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { id } = categoryRouteApi.useParams()

  return (
    <SuspenseQueryWrapper fallback={<CategorySummarySkeleton />}>
      <SuspenseQuery
        options={documentQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id, documentId: id },
        })}
        isDataEmpty={() => false}
      >
        {({ document }) => (
          <CategorySummary
            title={document.abbreviation}
            description={document.title}
            completedQuestionCount={document.completedQuestionCount}
            availableQuestionCount={document.availableQuestionCount}
          />
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
