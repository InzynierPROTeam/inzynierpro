import { PageNumber } from '@inzpro/domain/common/pagination'
import { publicationBatchesQueryOptions } from '@inzpro/queries/modules/publication-batches/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Link } from '@tanstack/react-router'
import {
  SuspenseQuery,
  SuspenseQueryWrapper,
  DefaultNoDataFallback,
} from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { publicationRoute, batchRequest } from '../utils'
import { PublicationBatchForm } from './PublicationBatchForm'

export const PublicationBatchesSection = () => {
  const { session } = staffRouteApi.useRouteContext()
  const { page } = publicationRoute.useSearch()

  return (
    <section className="app-layout-section gap-6">
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['publicationBatches.title']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <SuspenseQueryWrapper
        fallback={
          <div className="flex min-w-0 flex-col gap-4 rounded-2xl border p-5">
            <Skeleton className="h-7 w-2/3" />
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {['fresh', 'fixes', 'converted', 'rejected', 'duplicates'].map(key => (
                <Skeleton
                  key={key}
                  className="h-12 w-20"
                />
              ))}
            </div>
            <Skeleton className="h-5 w-1/2" />
            <div className="flex flex-col gap-3 border-t pt-4">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-6 w-full" />
            </div>
            <Skeleton className="h-9 w-36" />
          </div>
        }
      >
        <SuspenseQuery
          options={publicationBatchesQueryOptions(
            apiHttpClient,
            session.user.id,
            batchRequest(page),
          )}
          isDataEmpty={() => false}
        >
          {({ data, meta }) => (
            <>
              {data.length === 0 && <DefaultNoDataFallback />}
              {data.map(batch => (
                <PublicationBatchForm
                  key={
                    batch.groupId +
                    batch.drafts
                      .map(draft => draft.revisionId + draft.version)
                      .toSorted()
                      .join()
                  }
                  batch={batch}
                />
              ))}
              <div className="flex flex-wrap justify-between gap-3">
                {meta.page > 1 && (
                  <Button
                    variant="outline"
                    render={
                      <Link
                        to="/publication-batches"
                        search={{ page: PageNumber.make(meta.page - 1) }}
                      />
                    }
                  >
                    {m['publicationBatches.previous']()}
                  </Button>
                )}
                {meta.offset + meta.limit < meta.total && (
                  <Button
                    variant="outline"
                    render={
                      <Link
                        to="/publication-batches"
                        search={{ page: PageNumber.make(meta.page + 1) }}
                      />
                    }
                  >
                    {m['publicationBatches.next']()}
                  </Button>
                )}
              </div>
            </>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
