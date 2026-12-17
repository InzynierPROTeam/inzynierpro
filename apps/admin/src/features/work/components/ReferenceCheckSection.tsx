import { workKindReferenceCheck } from '@inzpro/domain/modules/work-items/work-item'
import { getWorkItemQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { detailRoute } from '../utils'
import { ReferenceCheckDetailsSection } from './ReferenceCheckDetailsSection'

export const ReferenceCheckSection = () => {
  const params = detailRoute.useParams()
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={null}>
      <SuspenseQuery
        options={getWorkItemQueryOptions(apiHttpClient, session.user.id, { params })}
        isDataEmpty={item => item.kind !== workKindReferenceCheck}
        noDataFallback={null}
      >
        {item => <ReferenceCheckDetailsSection status={item.status} />}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
