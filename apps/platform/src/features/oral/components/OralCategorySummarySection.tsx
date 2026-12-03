import { oralCategoryQueryOptions } from '@inzpro/queries/modules/oral-study/queries'
import { Card, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import { BackLink } from '~platform/components/BackLink'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import {
  CategorySummaryCard,
  CategorySummaryCardSkeleton,
} from '~platform/features/learningSession/components/CategorySummaryCard'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { OralFavoritesLinkTileContent } from '~platform/features/oralFavorites/components/OralFavoritesLinkTileContent'
import { OralQuestionNotesLinkTileContent } from '~platform/features/oralQuestionNotes/components/OralQuestionNotesLinkTileContent'
import { OralReviewTileContent } from '~platform/features/oralReviews/components/OralReviewTileContent'
import { OralCategorySessionContent } from '~platform/features/oralSession/components/OralCategorySessionContent'
import { apiHttpClient } from '~platform/lib/api-client'

import { oralCategoryRouteApi } from '../utils'

export const OralCategorySummarySection = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { id } = oralCategoryRouteApi.useParams()

  return (
    <section className="app-layout-section @container gap-8">
      <BackLink fallback={{ to: '/ustny' }} />
      <SuspenseQueryWrapper fallback={<CategorySummaryCardSkeleton />}>
        <SuspenseQuery
          options={oralCategoryQueryOptions(apiHttpClient, user.id, {
            params: { qualificationPathId: selectedPath.id, categoryId: id },
          })}
          isDataEmpty={() => false}
        >
          {({ category }) => (
            <div className="flex gap-8 @max-3xl:flex-col">
              <CategorySummaryCard
                title={category.name}
                description="Pytania do egzaminu ustnego"
                completedQuestionCount={category.completedQuestionCount}
                availableQuestionCount={category.availableQuestionCount}
              />
              <div className="flex flex-1 flex-col gap-8">
                <Card className="flex-1">
                  <CardHeader>
                    <CardTitle>
                      <h2>Sesja nauki</h2>
                    </CardTitle>
                  </CardHeader>
                  <OralCategorySessionContent
                    categoryId={category.id}
                    availableQuestionCount={category.availableQuestionCount}
                  />
                </Card>
                <Card
                  role="region"
                  aria-label="Powtórka z kategorii"
                  className="flex-1"
                >
                  <CardHeader>
                    <CardTitle>
                      <h2>Powtórka z kategorii</h2>
                    </CardTitle>
                  </CardHeader>
                  <OralReviewTileContent categoryId={category.id} />
                </Card>
                <Card
                  role="region"
                  aria-label="Ulubione z kategorii"
                  className="flex-1"
                >
                  <CardHeader>
                    <CardTitle>
                      <h2>Ulubione z kategorii</h2>
                    </CardTitle>
                  </CardHeader>
                  <OralFavoritesLinkTileContent categoryId={category.id} />
                </Card>
                <Card
                  role="region"
                  aria-label="Notatki z kategorii"
                  className="flex-1"
                >
                  <CardHeader>
                    <CardTitle>
                      <h2>Notatki z kategorii</h2>
                    </CardTitle>
                  </CardHeader>
                  <OralQuestionNotesLinkTileContent categoryId={category.id} />
                </Card>
              </div>
            </div>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
