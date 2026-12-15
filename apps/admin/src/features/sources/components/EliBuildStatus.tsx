import {
  eliBuildFailed,
  eliBuildQueued,
  eliBuildSucceeded,
} from '@inzpro/domain/modules/learning-content/eli-build'
import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { getEliBuildQueryOptions } from '@inzpro/queries/modules/admin-sources/queries'
import { Button } from '@inzpro/ui/components/button'
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from '@inzpro/ui/components/empty'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Link } from '@tanstack/react-router'
import { Duration, Match } from 'effect'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { eliBuildRouteApi } from '../utils'
import { EliBuildForm } from './EliBuildForm'
import { EliBuildSummary } from './EliBuildSummary'

const pollingInterval = Duration.toMillis(Duration.seconds(2))

type BuildIdentifierProps = { identifier: EliIdentifier }

const EliBuildPending = ({ identifier }: BuildIdentifierProps) => (
  <div
    role="status"
    className="w-full max-w-2xl"
  >
    {m['sources.eliPending']({ identifier })}
  </div>
)

const EliBuildFailure = ({ identifier }: BuildIdentifierProps) => (
  <Empty role="alert">
    <EmptyHeader>
      <EmptyTitle>{m['sources.eliFailure']({ identifier })}</EmptyTitle>
    </EmptyHeader>
    <EmptyContent>
      <Button
        render={
          <Link
            to="/sources/add-eli"
            search={{}}
            replace
          />
        }
      >
        {m['common.tryAgain']()}
      </Button>
    </EmptyContent>
  </Empty>
)

const EliBuildSkeleton = () => (
  <div className="w-full max-w-2xl">
    <Skeleton className="h-6 w-56 max-w-full" />
  </div>
)

export const EliBuildStatus = () => {
  const { session } = staffRouteApi.useRouteContext()
  const buildId = eliBuildRouteApi.useSearch({ select: search => search.buildId })

  if (buildId === undefined) {
    return <EliBuildForm />
  }

  const options = getEliBuildQueryOptions(apiHttpClient, session.user.id, { params: { buildId } })

  return (
    <SuspenseQueryWrapper fallback={<EliBuildSkeleton />}>
      <SuspenseQuery
        isDataEmpty={() => false}
        options={{
          ...options,
          refetchInterval: query =>
            query.state.data?.status === eliBuildQueued ? pollingInterval : false,
        }}
      >
        {build =>
          Match.value(build).pipe(
            Match.when({ status: eliBuildQueued }, result => (
              <EliBuildPending identifier={result.identifier} />
            )),
            Match.when({ status: eliBuildFailed }, result => (
              <EliBuildFailure identifier={result.identifier} />
            )),
            Match.when({ status: eliBuildSucceeded }, result => <EliBuildSummary build={result} />),
            Match.exhaustive,
          )
        }
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
