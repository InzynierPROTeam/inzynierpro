import { workKindPersonalDataCheck } from '@inzpro/domain/modules/work-items/work-item'
import {
  getWorkItemQueryOptions,
  listWorkSourcesQueryOptions,
} from '@inzpro/queries/modules/work-items/queries'
import { ItemGroup } from '@inzpro/ui/components/item'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { PageControls } from '~admin/components/PageControls'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { useWorkPage } from '../hooks/useWorkPage'
import { detailRoute } from '../utils'
import { SourceItem, SourceItemSkeleton } from './SourceItem'

export const SourcesSection = () => (
  <ItemGroup
    render={<section />}
    aria-labelledby="work-count"
    className="app-layout-section gap-4 empty:hidden"
  >
    <SuspenseQueryWrapper fallback={<SourcesSkeleton />}>
      <SourcesContent />
    </SuspenseQueryWrapper>
  </ItemGroup>
)

const SourcesContent = () => {
  const params = detailRoute.useParams()
  const { session } = staffRouteApi.useRouteContext()
  const { page, changePage } = useWorkPage('sourcePage')

  return (
    <SuspenseQuery
      options={getWorkItemQueryOptions(apiHttpClient, session.user.id, { params })}
      isDataEmpty={() => false}
    >
      {item => (
        <>
          <SuspenseQuery
            options={listWorkSourcesQueryOptions(apiHttpClient, session.user.id, {
              params,
              query: { page },
            })}
            isDataEmpty={result => result.meta.total === 0}
            noDataFallback={null}
          >
            {({ data, meta }) => (
              <>
                <SectionHeader>
                  <SectionHeaderContent>
                    <SectionHeaderTitle id="work-count">
                      {m['work.count']()} ({item.submissionCount})
                    </SectionHeaderTitle>
                  </SectionHeaderContent>
                </SectionHeader>
                {data.map(source => (
                  <SourceItem
                    key={source.id}
                    source={source}
                    status={item.status}
                    detached={!source.attached && item.kind !== workKindPersonalDataCheck}
                  />
                ))}

                <PageControls
                  meta={meta}
                  onPageChange={changePage}
                />
              </>
            )}
          </SuspenseQuery>
        </>
      )}
    </SuspenseQuery>
  )
}

const SourcesSkeleton = () => (
  <>
    <Skeleton className="h-7 w-48" />
    <SourceItemSkeleton />
  </>
)
