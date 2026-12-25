import type { WorkItem } from '@inzpro/api-contracts/modules/work-items/responses'
import type { Uuid } from '@inzpro/domain/common/id'
import { PageNumber } from '@inzpro/domain/common/pagination'
import { listWorkSourcesQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { PageControls } from '~admin/components/PageControls'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { detailRoute } from '../utils'

type ReplyOverridesProps = {
  page: number
  attachedCount: WorkItem['submissionCount']
  onPageChange: (next: number) => void
  children: (id: Uuid) => React.ReactNode
}

export const ReplyOverrides: React.FC<ReplyOverridesProps> = props => (
  <SuspenseQueryWrapper fallback={<ReplyOverridesSkeleton />}>
    <ReplyOverridesContent {...props} />
  </SuspenseQueryWrapper>
)

const ReplyOverridesContent: React.FC<ReplyOverridesProps> = ({
  page,
  attachedCount,
  onPageChange,
  children,
}) => {
  const { session } = staffRouteApi.useRouteContext()
  const params = detailRoute.useParams()

  return (
    <SuspenseQuery
      options={listWorkSourcesQueryOptions(apiHttpClient, session.user.id, {
        params,
        query: { page: PageNumber.make(page) },
      })}
      isDataEmpty={() => false}
    >
      {({ data, meta }) => (
        <>
          {data.filter(source => source.attached).map(source => children(source.id))}
          <PageControls
            meta={{ ...meta, total: attachedCount }}
            onPageChange={onPageChange}
          />
        </>
      )}
    </SuspenseQuery>
  )
}

const ReplyOverridesSkeleton = () => (
  <div className="flex flex-col gap-2">
    <Skeleton className="h-5 w-36" />
    <Skeleton className="h-16 w-full" />
  </div>
)
