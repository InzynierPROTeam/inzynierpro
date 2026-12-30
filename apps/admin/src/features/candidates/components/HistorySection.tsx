import { PageNumber } from '@inzpro/domain/common/pagination'
import { RejectionReason } from '@inzpro/domain/modules/candidates/candidate'
import { listCandidateHistoryQueryOptions } from '@inzpro/queries/modules/candidates/queries'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Schema } from 'effect'
import { PageControls } from '~admin/components/PageControls'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { formatTime } from '~admin/utils/format-time'

import { detailRoute } from '../utils'
import { CandidateBadge } from './CandidateBadge'

export const HistorySection = () => {
  const params = detailRoute.useParams()
  const { session } = detailRoute.useRouteContext()
  const navigate = detailRoute.useNavigate()
  const query = detailRoute.useSearch()

  const changePage = (page: number) =>
    void navigate({ search: { page: PageNumber.make(page) }, replace: true })

  return (
    <section
      aria-labelledby="candidate-history"
      className="flex flex-col gap-2"
    >
      <SectionHeader size="sm">
        <SectionHeaderContent>
          <SectionHeaderTitle id="candidate-history">
            {m['candidates.history']()}
          </SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <SuspenseQueryWrapper fallback={<Skeleton className="h-20 w-full" />}>
        <SuspenseQuery
          options={listCandidateHistoryQueryOptions(apiHttpClient, session.user.id, {
            params,
            query,
          })}
          isDataEmpty={result => result.meta.total === 0}
          noDataFallback={null}
        >
          {({ data, meta }) => (
            <>
              <ol className="divide-y">
                {data.map(event => (
                  <li
                    key={event.id}
                    className="flex flex-col gap-2 py-3 text-sm wrap-anywhere"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <CandidateBadge status={event.status} />
                      <time
                        className="text-muted-foreground"
                        dateTime={event.createdAt}
                      >
                        {formatTime(event.createdAt)}
                      </time>
                    </div>
                    {Schema.is(RejectionReason)(event.reason) && (
                      <p>{m[`candidates.${event.reason}`]()}</p>
                    )}
                    {event.note && <p className="whitespace-pre-wrap">{event.note}</p>}
                  </li>
                ))}
              </ol>
              <PageControls
                meta={meta}
                onPageChange={changePage}
              />
            </>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
