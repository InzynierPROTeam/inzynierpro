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
      <SuspenseQueryWrapper fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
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
