import { mockExamHistoryInfiniteQueryOptions } from '@inzpro/queries/modules/mock-exams/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { ItemGroup } from '@inzpro/ui/components/item'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { CircleAlert, ClipboardList } from 'lucide-react'
import type React from 'react'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { MockExamAttemptItem, MockExamAttemptItemSkeleton } from './MockExamAttemptItem'

export const MockExamHistorySection = () => (
  <section
    aria-labelledby="mock-exam-history-title"
    className="app-layout-section @container gap-6"
  >
    <SectionHeader size="sm">
      <SectionHeaderContent>
        <SectionHeaderTitle
          id="mock-exam-history-title"
          render={<h2 />}
        >
          Historia podejść
        </SectionHeaderTitle>
        <SectionHeaderDescription>
          Wszystkie Twoje podejścia do egzaminu próbnego, od najnowszego. Otwórz podejście, aby
          zobaczyć jego podsumowanie.
        </SectionHeaderDescription>
      </SectionHeaderContent>
    </SectionHeader>
    <ItemGroup>
      <SuspenseQueryWrapper
        fallback={<MockExamHistorySkeleton />}
        errorFallback={({ reset }) => <MockExamHistoryError reset={reset} />}
      >
        <MockExamHistoryList />
      </SuspenseQueryWrapper>
    </ItemGroup>
  </section>
)

const MockExamHistoryList = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseInfiniteQuery
      options={mockExamHistoryInfiniteQueryOptions(apiHttpClient, user.id, {
        params: { qualificationPathId: selectedPath.id },
        query: {},
      })}
      isDataEmpty={data => data.pages.every(page => page.data.length === 0)}
      noDataFallback={<MockExamHistoryEmpty />}
    >
      {({ data, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError }) => (
        <>
          {data.pages
            .flatMap(page => page.data)
            .map(attempt => (
              <MockExamAttemptItem
                key={attempt.id}
                attempt={attempt}
              />
            ))}
          <InfiniteQueryFooter
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            isFetchNextPageError={isFetchNextPageError}
            fetchNextPage={fetchNextPage}
          />
        </>
      )}
    </SuspenseInfiniteQuery>
  )
}

const MockExamHistorySkeleton = () => (
  <>
    <MockExamAttemptItemSkeleton />
    <MockExamAttemptItemSkeleton />
    <MockExamAttemptItemSkeleton />
  </>
)

const MockExamHistoryEmpty = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <ClipboardList />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Brak podejść do egzaminu</EmptyTitle>
      <EmptyDescription>Nie masz jeszcze podejść do egzaminu na tej ścieżce.</EmptyDescription>
    </EmptyHeader>
  </Empty>
)

type MockExamHistoryErrorProps = { reset: () => void }

const MockExamHistoryError: React.FC<MockExamHistoryErrorProps> = ({ reset }) => (
  <Empty role="alert">
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <CircleAlert />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Nie udało się wczytać historii</EmptyTitle>
      <EmptyDescription>Spróbuj ponownie za chwilę.</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button onClick={reset}>Spróbuj ponownie</Button>
    </EmptyContent>
  </Empty>
)
