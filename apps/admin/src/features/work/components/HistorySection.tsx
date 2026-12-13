import { listWorkHistoryQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { PageControls } from '~admin/components/PageControls'
import {
  DefaultErrorFallback,
  SuspenseQueryWrapper,
  SuspenseQuery,
} from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { useWorkPage } from '../hooks/useWorkPage'
import { detailRoute } from '../utils'
import { HistoryEntry } from './HistoryEntry'
import { NoteForm } from './NoteForm'

export const HistorySection = () => (
  <section
    aria-labelledby="work-history"
    className="app-layout-section gap-4"
  >
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle id="work-history">{m['work.history']()}</SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <SuspenseQueryWrapper fallback={<Skeleton className="h-24 w-full" />}>
      <NoteForm />
    </SuspenseQueryWrapper>
    <ol className="divide-y">
      <SuspenseQueryWrapper
        fallback={<HistorySkeleton />}
        errorFallback={props => (
          <li>
            <DefaultErrorFallback {...props} />
          </li>
        )}
      >
        <HistoryContent />
      </SuspenseQueryWrapper>
    </ol>
  </section>
)

const HistoryContent = () => {
  const params = detailRoute.useParams()
  const { session } = staffRouteApi.useRouteContext()
  const { page, changePage } = useWorkPage('historyPage')

  return (
    <SuspenseQuery
      options={listWorkHistoryQueryOptions(apiHttpClient, session.user.id, {
        params,
        query: { page },
      })}
      isDataEmpty={result => result.meta.total === 0}
      noDataFallback={null}
    >
      {({ data, meta }) => (
        <>
          {data.map(event => (
            <HistoryEntry
              key={event.id}
              event={event}
            />
          ))}
          <li className="empty:hidden">
            <PageControls
              meta={meta}
              onPageChange={changePage}
            />
          </li>
        </>
      )}
    </SuspenseQuery>
  )
}

const HistorySkeleton = () => (
  <>
    {[1, 2].map(row => (
      <li
        className="flex flex-col gap-1 py-4"
        key={row}
      >
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-5 w-36" />
      </li>
    ))}
  </>
)
