import { workAssigneeValues, workAssigneeMe } from '@inzpro/domain/modules/work-items/work-item'
import { getWorkCountsQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Link } from '@tanstack/react-router'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Counters = () => (
  <SuspenseQueryWrapper fallback={<CountersSkeleton />}>
    <CountersContent />
  </SuspenseQueryWrapper>
)

const CountersContent = () => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      options={getWorkCountsQueryOptions(apiHttpClient, session.user.id)}
      isDataEmpty={() => false}
    >
      {data => (
        <div className="flex flex-wrap gap-3">
          {workAssigneeValues.map(assignee => (
            <Link
              className="bg-card hover:bg-muted flex min-w-40 flex-1 flex-col gap-1 rounded-xl border p-4"
              key={assignee}
              to="/work"
              search={{ status: 'active', assignee }}
            >
              <span className="text-muted-foreground text-sm">
                {assignee === workAssigneeMe ? m['work.mine']() : m['work.unassigned']()}
              </span>
              <strong className="text-2xl tabular-nums">
                {assignee === workAssigneeMe ? data.mine : data.unassigned}
              </strong>
            </Link>
          ))}
        </div>
      )}
    </SuspenseQuery>
  )
}

const CountersSkeleton = () => (
  <div className="flex flex-wrap gap-3">
    <Skeleton className="h-24 min-w-40 flex-1 rounded-xl" />
    <Skeleton className="h-24 min-w-40 flex-1 rounded-xl" />
  </div>
)
