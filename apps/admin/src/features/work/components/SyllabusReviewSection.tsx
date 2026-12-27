import { getSyllabusReviewQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { detailRoute } from '../utils'
import { SyllabusReviewSummary } from './SyllabusReviewSummary'

export const SyllabusReviewSection = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = detailRoute.useParams()

  return (
    <section
      aria-label={m['work.syllabus_review']()}
      className="app-layout-section gap-5"
    >
      <SuspenseQueryWrapper fallback={<Skeleton className="h-64 w-full" />}>
        <SuspenseQuery
          options={getSyllabusReviewQueryOptions(apiHttpClient, session.user.id, { params })}
          isDataEmpty={() => false}
        >
          {review => <SyllabusReviewSummary review={review} />}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
