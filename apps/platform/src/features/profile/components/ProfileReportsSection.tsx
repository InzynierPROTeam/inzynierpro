import type { MySubmission } from '@inzpro/api-contracts/modules/submissions/responses'
import { mySubmissionsInfiniteQueryOptions } from '@inzpro/queries/modules/submissions/queries'
import { Badge } from '@inzpro/ui/components/badge'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemGroup,
  ItemHeader,
  ItemTitle,
} from '@inzpro/ui/components/item'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { formatDate } from '@inzpro/utils/date'
import { Flag } from 'lucide-react'
import type React from 'react'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import {
  questionReportKindLabels,
  questionReportLocationLabels,
  reportedQuestionKindLabels,
  submissionStatusBadgeVariants,
  submissionStatusLabels,
} from '~platform/features/submissions/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { profileRouteApi } from '../utils'

export const ProfileReportsSection = () => {
  const {
    session: { user },
  } = profileRouteApi.useRouteContext()

  return (
    <section
      aria-labelledby="profile-reports-title"
      className="app-layout-section gap-12"
    >
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle id="profile-reports-title">Moje zgłoszenia</SectionHeaderTitle>
          <SectionHeaderDescription>
            Zgłoszone błędy w pytaniach, ich status i odpowiedź redakcji.
          </SectionHeaderDescription>
        </SectionHeaderContent>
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

type SubmissionItemProps = { submission: MySubmission }

const SubmissionItem: React.FC<SubmissionItemProps> = ({ submission }) => (
  <Item
    render={<li />}
    variant="outline"
  >
    <ItemHeader>
      <ItemTitle>{questionReportKindLabels[submission.kind]}</ItemTitle>
      <Badge
        size="sm"
        variant={submissionStatusBadgeVariants[submission.status]}
      >
        {submissionStatusLabels[submission.status]}
      </Badge>
    </ItemHeader>
    <ItemContent>
      <ItemDescription className="line-clamp-2">
        {reportedQuestionKindLabels[submission.question.kind]}
        {submission.question.text !== null && `: ${submission.question.text}`}
      </ItemDescription>
      {submission.comment !== null && (
        <p className="text-sm">
          <span className="font-medium">Twój komentarz:</span> {submission.comment}
        </p>
      )}
      {submission.editorReply !== null && (
        <p className="text-sm">
          <span className="font-medium">Odpowiedź redakcji:</span> {submission.editorReply}
        </p>
      )}
    </ItemContent>
    <ItemFooter className="text-muted-foreground text-xs">
      <span>{questionReportLocationLabels[submission.location]}</span>
      <time dateTime={submission.createdAt}>{formatDate(submission.createdAt)}</time>
    </ItemFooter>
  </Item>
)

const NoReports = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <Flag />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Nie masz jeszcze zgłoszeń</EmptyTitle>
      <EmptyDescription>
        Błąd w pytaniu zgłosisz po udzieleniu odpowiedzi, przy wyjaśnieniu.
      </EmptyDescription>
    </EmptyHeader>
  </Empty>
)
