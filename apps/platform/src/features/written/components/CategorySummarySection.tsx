import { documentQueryOptions } from '@inzpro/queries/modules/written-study/queries'
import { BackLink } from '~platform/components/BackLink'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import {
  CategorySummaryCard,
  CategorySummaryCardSkeleton,
} from '~platform/features/learningSession/components/CategorySummaryCard'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { categoryRouteApi } from '../utils'
import { CategoryFavoritesCard } from './CategoryFavoritesCard'
import { CategoryNotesCard } from './CategoryNotesCard'
import { CategoryReviewCard } from './CategoryReviewCard'
import { CategorySessionCard } from './CategorySessionCard'

export const CategorySummarySection = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { id } = categoryRouteApi.useParams()

  return (
    <section className="app-layout-section @container gap-8">
      <BackLink fallback={{ to: '/nauka' }} />
      <SuspenseQueryWrapper fallback={<CategorySummaryCardSkeleton />}>
        <SuspenseQuery
          options={documentQueryOptions(apiHttpClient, user.id, {
            params: { qualificationPathId: selectedPath.id, documentId: id },
          })}
          isDataEmpty={() => false}
        >
          {({ document }) => (
            <div className="flex gap-8 @max-3xl:flex-col">
              <CategorySummaryCard
                title={document.title}
                description="Pytania do egzaminu pisemnego"
                completedQuestionCount={document.completedQuestionCount}
                availableQuestionCount={document.availableQuestionCount}
              />
              <div className="flex flex-1 flex-col gap-8">
                <CategorySessionCard
                  categoryId={document.id}
                  availableQuestionCount={document.availableQuestionCount}
                />
                <CategoryReviewCard categoryId={document.id} />
                <CategoryFavoritesCard categoryId={document.id} />
                <CategoryNotesCard categoryId={document.id} />
              </div>
            </div>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
