import { PageLimit } from '@inzpro/domain/common/pagination'
import { attemptReviewInfiniteQueryOptions } from '@inzpro/queries/modules/mock-exams/queries'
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
import { CircleAlert, Inbox } from 'lucide-react'
import type React from 'react'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { attemptSummaryRouteApi } from '../utils'
import {
  AttemptReviewQuestionCard,
  AttemptReviewQuestionCardSkeleton,
} from './AttemptReviewQuestionCard'

type AttemptReviewSectionProps = { afterQuestions?: React.ReactNode }

export const AttemptReviewSection = ({ afterQuestions }: AttemptReviewSectionProps) => (
  <section
    aria-labelledby="exam-review-heading"
    className="flex flex-col gap-6"
  >
    <div className="flex flex-col gap-2">
      <h2
        id="exam-review-heading"
        className="text-xl font-semibold"
      >
        Pytania i Twoje odpowiedzi
      </h2>
      <p className="text-muted-foreground text-sm">
        Przejrzyj rozwiązania i wyjaśnienia. Zapisz pytania i własne notatki na później.
      </p>
    </div>
    <ol
      aria-labelledby="exam-review-heading"
      className="flex flex-col gap-6"
    >
      <SuspenseQueryWrapper
        fallback={<AttemptReviewSkeleton />}
        errorFallback={({ reset }) => <AttemptReviewError reset={reset} />}
      >
        <AttemptReviewQuestions afterQuestions={afterQuestions} />
      </SuspenseQueryWrapper>
    </ol>
  </section>
)

const AttemptReviewQuestions = ({ afterQuestions }: AttemptReviewSectionProps) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { attemptId } = attemptSummaryRouteApi.useParams()

  return (
    <SuspenseInfiniteQuery
      options={{
        ...attemptReviewInfiniteQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id, attemptId },
          query: { limit: PageLimit.make(5) },
        }),
        select: data => ({ ...data, questions: data.pages.flatMap(page => page.data) }),
      }}
      isDataEmpty={data => data.questions.length === 0}
      noDataFallback={<AttemptReviewEmpty />}
    >
      {({ data, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError }) => (
        <>
          {data.questions.map(question => (
            <li key={question.position}>
              <AttemptReviewQuestionCard question={question} />
            </li>
          ))}
          {(hasNextPage || isFetchingNextPage || isFetchNextPageError) && (
            <li
              role="presentation"
              className="flex flex-col"
            >
              <InfiniteQueryFooter
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                isFetchNextPageError={isFetchNextPageError}
                fetchNextPage={fetchNextPage}
              />
            </li>
          )}
          {!hasNextPage && afterQuestions && <li role="presentation">{afterQuestions}</li>}
        </>
      )}
    </SuspenseInfiniteQuery>
  )
}

const AttemptReviewSkeleton = () => (
  <>
    <li>
      <AttemptReviewQuestionCardSkeleton />
    </li>
    <li>
      <AttemptReviewQuestionCardSkeleton />
    </li>
  </>
)

const AttemptReviewEmpty = () => (
  <li>
    <Empty>
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <Inbox />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>Brak pytań</EmptyTitle>
        <EmptyDescription>To podejście nie ma pytań do przejrzenia.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  </li>
)

type AttemptReviewErrorProps = { reset: () => void }

const AttemptReviewError: React.FC<AttemptReviewErrorProps> = ({ reset }) => (
  <li>
    <Empty role="alert">
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <CircleAlert />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>Nie udało się wczytać pytań</EmptyTitle>
        <EmptyDescription>Spróbuj ponownie za chwilę.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={reset}>Spróbuj ponownie</Button>
      </EmptyContent>
    </Empty>
  </li>
)
