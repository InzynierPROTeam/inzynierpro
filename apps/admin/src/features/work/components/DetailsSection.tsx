import { getWorkItemQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { BackLink } from '~admin/components/BackLink'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { detailRoute } from '../utils'
import { WorkItemProfile } from './WorkItemProfile'

export const DetailsSection = () => (
  <section className="app-layout-section gap-5">
    <BackLink fallback={{ to: '/work' }} />
    <SuspenseQueryWrapper fallback={<DetailsSkeleton />}>
      <DetailsContent />
    </SuspenseQueryWrapper>
  </section>
)

const DetailsContent = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = detailRoute.useParams()

  return (
    <SuspenseQuery
      options={getWorkItemQueryOptions(apiHttpClient, session.user.id, { params })}
      isDataEmpty={() => false}
    >
      {item => <WorkItemProfile item={item} />}
    </SuspenseQuery>
  )
}

const DetailsSkeleton = () => (
  <>
    <Skeleton className="h-14 w-72 max-w-full" />
    <Skeleton className="h-8 w-72 max-w-full" />
    <Skeleton className="h-16 w-96 max-w-full" />
  </>
)
