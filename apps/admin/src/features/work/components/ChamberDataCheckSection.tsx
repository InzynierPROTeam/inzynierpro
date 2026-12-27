import { workKindChamberDataCheck } from '@inzpro/domain/modules/work-items/work-item'
import { getWorkItemQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { detailRoute } from '../utils'
import { ChamberDataCheckRecords } from './ChamberDataCheckRecords'

export const ChamberDataCheckSection = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = detailRoute.useParams()

  return (
    <SuspenseQueryWrapper fallback={null}>
      <SuspenseQuery
        options={getWorkItemQueryOptions(apiHttpClient, session.user.id, { params })}
        isDataEmpty={() => false}
      >
        {item => item.kind === workKindChamberDataCheck && <ChamberDataCheckRecords />}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
