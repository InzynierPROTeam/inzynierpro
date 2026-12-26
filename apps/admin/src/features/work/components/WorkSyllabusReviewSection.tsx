import { workKindSyllabusReview } from '@inzpro/domain/modules/work-items/work-item'
import { getWorkItemQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { detailRoute } from '../utils'
import { SyllabusReviewSection } from './SyllabusReviewSection'

export const WorkSyllabusReviewSection = () => (
  <SuspenseQueryWrapper
    fallback={null}
    errorFallback={() => null}
  >
    <SyllabusReviewContent />
  </SuspenseQueryWrapper>
)

const SyllabusReviewContent = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = detailRoute.useParams()

  return (
    <SuspenseQuery
      options={getWorkItemQueryOptions(apiHttpClient, session.user.id, { params })}
      isDataEmpty={() => false}
    >
      {item => item.kind === workKindSyllabusReview && <SyllabusReviewSection />}
    </SuspenseQuery>
  )
}
