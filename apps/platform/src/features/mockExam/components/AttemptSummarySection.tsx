import { mockExamAttemptQueryOptions } from '@inzpro/queries/modules/mock-exams/queries'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { Match } from 'effect'
import { CircleSlash, FileQuestionMark, Hourglass } from 'lucide-react'
import type React from 'react'
import { BackLink } from '~platform/components/BackLink'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import {
  abandonedAttemptSummary,
  type AttemptSummary,
  attemptSummaryOf,
  attemptSummaryRouteApi,
  scoredAttemptSummary,
  unfinishedAttemptSummary,
} from '../utils'
import { AttemptNextStepCard } from './AttemptNextStepCard'
import { AttemptResultCard, AttemptResultCardSkeleton } from './AttemptResultCard'
import { AttemptReviewSection } from './AttemptReviewSection'
import { ResumeMockExamButton } from './ResumeMockExamButton'
import { RetryIncorrectAnswersCard } from './RetryIncorrectAnswersCard'

export const AttemptSummarySection = () => (
  <section className="app-layout-section @container gap-8">
    <BackLink fallback={{ to: '/pisemny/egzamin' }} />
    <div className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold">Podsumowanie egzaminu</h1>
      <p className="text-muted-foreground">
        Sprawdź wynik i wróć do pytań, które warto przećwiczyć.
      </p>
    </div>
    <SuspenseQueryWrapper fallback={<AttemptResultCardSkeleton />}>
      <AttemptSummaryContent />
    </SuspenseQueryWrapper>
    <AttemptNextStepCard />
  </section>
)

const AttemptSummaryContent = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { attemptId } = attemptSummaryRouteApi.useParams()

  return (
    <SuspenseQuery
      options={{
        ...mockExamAttemptQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id, attemptId },
        }),
        select: attemptSummaryOf,
      }}
      isDataEmpty={summary => summary === null}
      noDataFallback={<MissingAttempt />}
    >
      {summary => <AttemptSummaryState summary={summary} />}
    </SuspenseQuery>
  )
}

type AttemptSummaryStateProps = { summary: AttemptSummary }

const AttemptSummaryState: React.FC<AttemptSummaryStateProps> = ({ summary }) =>
  Match.value(summary).pipe(
    Match.discriminatorsExhaustive('kind')({
      [scoredAttemptSummary]: ({ attempt, result }) => (
        <>
          <AttemptResultCard
            attempt={attempt}
            result={result}
          />
          <AttemptReviewSection
            afterQuestions={
              attempt.retryQuestionCount > 0 && (
                <RetryIncorrectAnswersCard questionCount={attempt.retryQuestionCount} />
              )
            }
          />
        </>
      ),
      [abandonedAttemptSummary]: () => <AbandonedAttempt />,
      [unfinishedAttemptSummary]: () => <UnfinishedAttempt />,
    }),
  )

const MissingAttempt = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <FileQuestionMark />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Brak podejścia</EmptyTitle>
      <EmptyDescription>Nie znaleziono podejścia na Twojej ścieżce.</EmptyDescription>
    </EmptyHeader>
  </Empty>
)

const AbandonedAttempt = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <CircleSlash />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Egzamin przerwany</EmptyTitle>
      <EmptyDescription>To podejście zostało przerwane, więc nie ma wyniku.</EmptyDescription>
    </EmptyHeader>
  </Empty>
)

const UnfinishedAttempt = () => {
  const { attemptId } = attemptSummaryRouteApi.useParams()

  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <Hourglass />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>Egzamin w toku</EmptyTitle>
        <EmptyDescription>Podsumowanie będzie dostępne po zakończeniu egzaminu.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <ResumeMockExamButton attemptId={attemptId} />
      </EmptyContent>
    </Empty>
  )
}
