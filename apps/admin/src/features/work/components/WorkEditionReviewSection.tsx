import { workKindEditionReview } from '@inzpro/domain/modules/work-items/work-item'
import { getWorkItemQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { detailRoute } from '../utils'
import { EditionReviewSection } from './EditionReviewSection'

export const WorkEditionReviewSection = () => (
  <SuspenseQueryWrapper
    fallback={null}
    errorFallback={() => null}
  >
    <EditionReviewContent />
  </SuspenseQueryWrapper>
)

const EditionReviewContent = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = detailRoute.useParams()

  return (
    <SuspenseQuery
      options={getWorkItemQueryOptions(apiHttpClient, session.user.id, { params })}
      isDataEmpty={() => false}
    >
      {item => item.kind === workKindEditionReview && <EditionReviewSection status={item.status} />}
    </SuspenseQuery>
  )
}
