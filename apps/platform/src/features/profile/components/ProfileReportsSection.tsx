import { mySubmissionsInfiniteQueryOptions } from '@inzpro/queries/modules/submissions/queries'
import { ItemGroup } from '@inzpro/ui/components/item'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~platform/components/BackLink'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import {
  DefaultErrorFallback,
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { NoReports } from './reports/NoReports'
import { SubmissionItem, SubmissionItemSkeleton } from './reports/SubmissionItem'

export const ProfileReportsSection = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  return (
    <section
      aria-labelledby="profile-reports-title"
      className="app-layout-section gap-8"
    >
      <div className="flex flex-col gap-3">
        <BackLink fallback={{ to: '/profil' }} />
        <SectionHeader>
          <SectionHeaderContent>
            <SectionHeaderTitle
              id="profile-reports-title"
              render={<h1 />}
            >
              Moje zgłoszenia
            </SectionHeaderTitle>
            <SectionHeaderDescription>
              Zgłoszone błędy, pytania z egzaminu, problemy i pomysły, ich status i odpowiedź
              redakcji.
            </SectionHeaderDescription>
          </SectionHeaderContent>
        </SectionHeader>
      </div>
      <ItemGroup render={<ul />}>
        <SuspenseQueryWrapper
          fallback={<ProfileReportsSkeleton />}
          errorFallback={props => (
            <li>
              <DefaultErrorFallback {...props} />
            </li>
          )}
        >
          <SuspenseInfiniteQuery
            options={mySubmissionsInfiniteQueryOptions(apiHttpClient, user.id, { query: {} })}
            isDataEmpty={data => data.pages.every(page => page.data.length === 0)}
            noDataFallback={<NoReports />}
          >
            {({ data, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError }) => (
              <>
                {data.pages
                  .flatMap(page => page.data)
                  .map(submission => (
                    <SubmissionItem
                      key={submission.id}
                      submission={submission}
                    />
                  ))}
                {(hasNextPage || isFetchingNextPage || isFetchNextPageError) && (
                  <li className="flex flex-col">
                    <InfiniteQueryFooter
                      hasNextPage={hasNextPage}
                      isFetchingNextPage={isFetchingNextPage}
                      isFetchNextPageError={isFetchNextPageError}
                      fetchNextPage={fetchNextPage}
                    />
                  </li>
                )}
              </>
            )}
          </SuspenseInfiniteQuery>
        </SuspenseQueryWrapper>
      </ItemGroup>
    </section>
  )
}

const ProfileReportsSkeleton = () => (
  <>
    <SubmissionItemSkeleton />
    <SubmissionItemSkeleton />
    <SubmissionItemSkeleton />
  </>
)
