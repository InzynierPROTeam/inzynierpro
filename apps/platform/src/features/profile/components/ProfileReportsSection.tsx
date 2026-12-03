import { mySubmissionsInfiniteQueryOptions } from '@inzpro/queries/modules/submissions/queries'
import { Button } from '@inzpro/ui/components/button'
import { ItemGroup } from '@inzpro/ui/components/item'
import {
  SectionHeader,
  SectionHeaderActions,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Link } from '@tanstack/react-router'
import { ClipboardCheck } from 'lucide-react'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { RecalledQuestionSetDialog } from '~platform/features/submissions/components/recalled-question-set/RecalledQuestionSetDialog'
import { mySubmissionsHash } from '~platform/features/submissions/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { profileRouteApi } from '../utils'
import { NoReports } from './reports/NoReports'
import { SubmissionItem } from './reports/SubmissionItem'

export const ProfileReportsSection = () => {
  const {
    session: { user },
  } = profileRouteApi.useRouteContext()

  return (
    <section
      id={mySubmissionsHash}
      aria-labelledby="profile-reports-title"
      className="app-layout-section gap-12"
    >
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle id="profile-reports-title">Moje zgłoszenia</SectionHeaderTitle>
          <SectionHeaderDescription>
            Zgłoszone błędy, pytania z egzaminu, problemy i pomysły, ich status i odpowiedź
            redakcji.
          </SectionHeaderDescription>
        </SectionHeaderContent>
        <SectionHeaderActions>
          <Button
            nativeButton={false}
            variant="ghost"
            render={<Link to="/ankieta-po-egzaminie" />}
          >
            <ClipboardCheck />
            Ankieta po egzaminie
          </Button>
          <RecalledQuestionSetDialog />
        </SectionHeaderActions>
      </SectionHeader>
      <SuspenseQueryWrapper>
        <SuspenseInfiniteQuery
          options={mySubmissionsInfiniteQueryOptions(apiHttpClient, user.id, { query: {} })}
          isDataEmpty={data => data.pages.every(page => page.data.length === 0)}
          noDataFallback={<NoReports />}
        >
          {({ data, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError }) => (
            <div className="flex flex-col gap-4">
              <ItemGroup render={<ul />}>
                {data.pages
                  .flatMap(page => page.data)
                  .map(submission => (
                    <SubmissionItem
                      key={submission.id}
                      submission={submission}
                    />
                  ))}
              </ItemGroup>
              <InfiniteQueryFooter
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                isFetchNextPageError={isFetchNextPageError}
                fetchNextPage={fetchNextPage}
              />
            </div>
          )}
        </SuspenseInfiniteQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
