import { listWorkRedactionsQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { joinWithDivider } from '@inzpro/utils/string'
import { PageControls } from '~admin/components/PageControls'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { useWorkPage } from '../hooks/useWorkPage'
import { detailRoute, label, shortId } from '../utils'
import { Restore } from './Restore'

export const RedactionsSection = () => (
  <section
    aria-labelledby="work-redactions"
    className="app-layout-section gap-4 has-[>header:only-child]:hidden"
  >
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle id="work-redactions">{m['work.redactions']()}</SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <SuspenseQueryWrapper fallback={<RedactionsSkeleton />}>
      <RedactionsContent />
    </SuspenseQueryWrapper>
  </section>
)

const RedactionsContent = () => {
  const params = detailRoute.useParams()
  const { session } = staffRouteApi.useRouteContext()
  const { page, changePage } = useWorkPage('redactionPage')

  return (
    <SuspenseQuery
      options={listWorkRedactionsQueryOptions(apiHttpClient, session.user.id, {
        params,
        query: { page },
      })}
      isDataEmpty={result => result.meta.total === 0}
      noDataFallback={null}
    >
      {({ data, meta }) => (
        <>
          {data.map(redaction => (
            <div
              key={redaction.id}
              className="flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-sm"
            >
              <span>
                {joinWithDivider([label(redaction.field), shortId(redaction.sourceId)], ' · ')}{' '}
                {redaction.position || ''}
              </span>
              <Restore redaction={redaction} />
            </div>
          ))}
          <PageControls
            meta={meta}
            onPageChange={changePage}
          />
        </>
      )}
    </SuspenseQuery>
  )
}

const RedactionsSkeleton = () => (
  <div className="flex items-center justify-between gap-2 border-b pb-3">
    <Skeleton className="h-5 w-36" />
    <Skeleton className="h-9 w-28 rounded-full" />
  </div>
)
