import { getCandidateQueryOptions } from '@inzpro/queries/modules/candidates/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { BackLink } from '~admin/components/BackLink'
import { EmptyMessage } from '~admin/components/EmptyMessage'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { detailRoute } from '../utils'
import { CandidateProfile } from './CandidateProfile'

export const CandidateSection = () => {
  const { session } = detailRoute.useRouteContext()
  const params = detailRoute.useParams()

  return (
    <section className="app-layout-section gap-5">
      <BackLink fallback={{ to: '/candidates' }} />
      <SuspenseQueryWrapper
        fallback={
          <>
            <Skeleton className="h-14 w-72 max-w-full" />
            <Skeleton className="h-32 w-full" />
          </>
        }
      >
        <SuspenseQuery
          options={getCandidateQueryOptions(apiHttpClient, session.user.id, { params })}
          isDataEmpty={record => record === null}
          noDataFallback={<EmptyMessage title={m['candidates.missing']()} />}
        >
          {record =>
            record && (
              <CandidateProfile
                key={record.id}
                record={record}
              />
            )
          }
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
