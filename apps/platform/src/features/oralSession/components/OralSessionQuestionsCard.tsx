import type { OralSessionQuestionResult } from '@inzpro/api-contracts/modules/oral-study/responses'
import type { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralSessionResultsInfiniteQueryOptions } from '@inzpro/queries/modules/oral-study/queries'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Link } from '@tanstack/react-router'
import { Match } from 'effect'
import type React from 'react'
import { cx } from 'tailwind-variants'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { oralSessionSummaryRouteApi, selfAssessmentLevels } from '../utils'

const skeletonCount = 10

export const OralSessionQuestionsCard = () => (
  <Card>
    <CardHeader>
      <CardTitle>
        <h2>Pytania i Twoja samoocena</h2>
      </CardTitle>
      <CardDescription>Wybierz pytanie, aby wrócić do jego opracowania.</CardDescription>
    </CardHeader>
    <CardContent>
      <ol
        aria-label="Pytania sesji"
        className="flex flex-wrap gap-3"
      >
        <SuspenseQueryWrapper fallback={<QuestionResultsSkeleton />}>
          <QuestionResults />
        </SuspenseQueryWrapper>
      </ol>
    </CardContent>
  </Card>
)

const QuestionResults = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { sessionId } = oralSessionSummaryRouteApi.useParams()

  return (
    <SuspenseInfiniteQuery
      options={oralSessionResultsInfiniteQueryOptions(apiHttpClient, user.id, {
        params: { qualificationPathId: selectedPath.id, sessionId },
        query: {},
      })}
      isDataEmpty={data => data.pages.every(page => page.data.length === 0)}
      noDataFallback={null}
    >
      {({ data, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage }) => (
        <>
          {data.pages
            .flatMap(page => page.data)
            .map(result => (
              <li key={result.position}>
                <QuestionResultLink
                  sessionId={sessionId}
                  result={result}
                />
              </li>
            ))}
          {(hasNextPage || isFetchingNextPage || isFetchNextPageError) && (
            <li className="flex basis-full flex-col">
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
  )
}

const resultLabel = ({ selfAssessment, isWithdrawn }: OralSessionQuestionResult) =>
  Match.value(selfAssessment).pipe(
    Match.when(Match.null, () => (isWithdrawn ? 'pytanie wycofane' : 'bez samooceny')),
    Match.orElse(value => selfAssessmentLevels[value].label),
  )

type QuestionResultLinkProps = {
  sessionId: OralStudySessionId
  result: OralSessionQuestionResult
}

const QuestionResultLink: React.FC<QuestionResultLinkProps> = ({ sessionId, result }) => (
  <Link
    to="/ustny/sesja/$sessionId/$questionNumber"
    params={{ sessionId, questionNumber: result.position }}
    aria-label={`Pytanie ${result.position}: ${resultLabel(result)}`}
    className="group/result block rounded-full"
  >
    <IconWrapper
      className={cx(
        'border text-sm font-semibold transition-colors duration-150',
        result.selfAssessment === null
          ? 'border-border bg-background/50 text-muted-foreground group-hover/result:bg-muted'
          : selfAssessmentLevels[result.selfAssessment].linkClassName,
      )}
    >
      {result.position}
    </IconWrapper>
  </Link>
)

const QuestionResultsSkeleton = () =>
  Array.from({ length: skeletonCount }, (_, index) => (
    <li key={index}>
      <Skeleton className="size-10 rounded-full" />
    </li>
  ))
