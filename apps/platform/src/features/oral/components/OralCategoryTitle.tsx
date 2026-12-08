import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { oralCategoryQueryOptions } from '@inzpro/queries/modules/oral-study/queries'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

type OralCategoryTitleProps = { categoryId: OralQuestionCategoryId }

export const OralCategoryTitle: React.FC<OralCategoryTitleProps> = ({ categoryId }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper
      fallback={<OralCategoryTitleSkeleton />}
      errorFallback={() => <OralCategoryTitleError />}
    >
      <SuspenseQuery
        options={{
          ...oralCategoryQueryOptions(apiHttpClient, user.id, {
            params: { qualificationPathId: selectedPath.id, categoryId },
          }),
          select: ({ category }) => category.name,
        }}
        isDataEmpty={() => false}
      >
        {title => title}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

const OralCategoryTitleSkeleton = () => <TextSkeleton className="max-w-sm" />

const OralCategoryTitleError = () => 'Kategoria pytań ustnych'
