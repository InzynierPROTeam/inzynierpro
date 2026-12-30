import type { Uuid } from '@inzpro/domain/common/id'
import { getCategoryReviewQueryOptions } from '@inzpro/queries/modules/candidates/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { EmptyMessage } from '~admin/components/EmptyMessage'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { CategoryReviewForm } from './CategoryReviewForm'
import { ManagedCategories } from './ManagedCategories'

type CategoryReviewSectionProps = { id: Uuid }

export const CategoryReviewSection = ({ id }: CategoryReviewSectionProps) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={<Skeleton className="h-32 w-full" />}>
      <SuspenseQuery
        options={getCategoryReviewQueryOptions(apiHttpClient, session.user.id, { params: { id } })}
        isDataEmpty={() => false}
      >
        {review => {
          if (!review || (!review.roots.length && !review.children.length)) {
            return <EmptyMessage title={m['oralCategories.emptyReview']()} />
          }

          if (review.mappings) {
            return <p>{m['oralCategories.approved']()}</p>
          }

          return (
            <ManagedCategories>
              {catalogue => (
                <CategoryReviewForm
                  id={id}
                  key={id}
                  review={review}
                  catalogue={catalogue}
                />
              )}
            </ManagedCategories>
          )
        }}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
