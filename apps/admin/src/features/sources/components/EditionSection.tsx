import type { SourceEditions } from '@inzpro/api-contracts/modules/learning-content/responses'
import { adminSourcesKeys } from '@inzpro/queries/modules/admin-sources/keys'
import { getEditionQueryOptions } from '@inzpro/queries/modules/admin-sources/queries'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { useQueryClient } from '@tanstack/react-query'
import { Duration, Match } from 'effect'
import { BackLink } from '~admin/components/BackLink'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { editionRouteApi } from '../utils'
import { DraftEditionForm } from './DraftEditionForm'
import { EditionDocument } from './EditionDocument'
import { PublishedEdition } from './PublishedEdition'

const pdfRenewalMinutes = 45
const pdfRenewalInterval = Duration.toMillis(Duration.minutes(pdfRenewalMinutes))

export const EditionSection = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = editionRouteApi.useParams()

  return (
    <section className="app-layout-section gap-6">
      <SuspenseQueryWrapper fallback={<EditionSkeleton />}>
        <SuspenseQuery
          options={{
            ...getEditionQueryOptions(apiHttpClient, session.user.id, { params }),
            refetchInterval: pdfRenewalInterval,
          }}
          isDataEmpty={() => false}
        >
          {edition => (
            <>
              <BackLink
                fallback={{
                  to: '/sources/$documentId',
                  params: { documentId: edition.documentId },
                }}
              />
              <SectionHeader>
                <SectionHeaderContent>
                  <SectionHeaderTitle
                    className="wrap-anywhere"
                    render={<h1 />}
                  >
                    {edition.label}
                  </SectionHeaderTitle>
                  <EditionDocument edition={edition} />
                </SectionHeaderContent>
              </SectionHeader>
              {Match.value(edition.publishedAt !== null).pipe(
                Match.when(false, () => (
                  <DraftEditionForm
                    key={edition.id}
                    edition={edition}
                  />
                )),
                Match.when(true, () => (
                  <PublishedEdition
                    key={edition.id}
                    edition={edition}
                  />
                )),
                Match.exhaustive,
              )}
            </>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}

const EditionSkeleton = () => {
  const { session } = staffRouteApi.useRouteContext()
  const { editionId } = editionRouteApi.useParams()

  const pages = useQueryClient().getQueriesData<typeof SourceEditions.Type>({
    queryKey: adminSourcesKeys.editionLists(session.user.id),
  })

  const published = pages.some(([, page]) =>
    page?.data.some(item => item.id === editionId && item.publishedAt !== null),
  )

  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <Skeleton className="h-5 w-28" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-7 w-2/3" />
        <Skeleton className="h-5 w-40" />
      </div>
      {Match.value(published).pipe(
        Match.when(true, () => <PublishedSkeleton />),
        Match.when(false, () => <DraftSkeleton />),
        Match.exhaustive,
      )}
      <Skeleton className="h-5 w-48" />
      <Skeleton className="h-10 w-40" />
    </div>
  )
}

const PublishedSkeleton = () => (
  <>
    <Skeleton className="h-9 w-48" />
    {['kind', 'date', 'url', 'file'].map(name => (
      <div
        key={name}
        className="grid gap-2 sm:grid-cols-[12rem_1fr] sm:gap-4"
      >
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-5 w-full" />
      </div>
    ))}
    <Skeleton className="h-5 w-28" />
    <Skeleton className="h-10 w-full" />
  </>
)

const DraftSkeleton = () => (
  <div className="flex flex-col gap-5">
    {[
      'label',
      'kind',
      'date',
      'url',
      'baseText',
      'amendments',
      'stateDate',
      'file',
      'availability',
    ].map(name => (
      <div
        key={name}
        className="flex flex-col gap-2"
      >
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-10 w-full" />
      </div>
    ))}
  </div>
)
