import type {
  OralQuizCheck,
  OralSessionQuiz,
} from '@inzpro/api-contracts/modules/oral-study/responses'
import { knowledgeCheckRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { quizLocation } from '@inzpro/domain/modules/submissions/question-report'
import {
  oralQuizChecksInfiniteQueryOptions,
  oralSessionQuizQueryOptions,
} from '@inzpro/queries/modules/oral-study/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Match } from 'effect'
import { Flag, LoaderCircle } from 'lucide-react'
import type React from 'react'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import {
  SuspenseInfiniteQuery,
  SuspenseQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { SessionAnswerFormSkeleton } from '~platform/features/learningSession/components/SessionAnswerFormSkeleton'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import {
  oralSessionSummaryRouteApi,
  supportedKnowledgeCheckFormats,
} from '~platform/features/oralSession/utils'
import { QuestionReportDialog } from '~platform/features/submissions/components/QuestionReportDialog'
import { apiHttpClient } from '~platform/lib/api-client'

import { useStartOralSessionQuiz } from '../hooks/useStartOralSessionQuiz'
import { availableQuizOffer, type QuizOffer, quizOfferOf, startedQuizOffer } from '../utils'
import { OralQuizCheckForm } from './OralQuizCheckForm'

export const OralSessionQuizCard = () => (
  <SuspenseQueryWrapper fallback={<QuizOfferSkeleton />}>
    <OralSessionQuizContent />
  </SuspenseQueryWrapper>
)

const OralSessionQuizContent = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { sessionId } = oralSessionSummaryRouteApi.useParams()

  return (
    <SuspenseQuery
      options={{
        ...oralSessionQuizQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id, sessionId },
        }),
        select: quizOfferOf,
      }}
      isDataEmpty={offer => offer === null}
      noDataFallback={null}
    >
      {offer => <QuizOfferState offer={offer} />}
    </SuspenseQuery>
  )
}

type QuizOfferStateProps = { offer: QuizOffer }

const QuizOfferState: React.FC<QuizOfferStateProps> = ({ offer }) =>
  Match.value(offer).pipe(
    Match.discriminatorsExhaustive('kind')({
      [startedQuizOffer]: ({ quiz }) => <OralSessionQuizChecks quiz={quiz} />,
      [availableQuizOffer]: () => <QuizOfferCard />,
    }),
  )

const QuizOfferCard = () => (
  <Card>
    <CardHeader>
      <CardTitle>
        <h2>Sprawdź swoją wiedzę</h2>
      </CardTitle>
      <CardDescription>
        Kilka szybkich pytań pomoże Ci utrwalić to, czego się nauczyłeś.
      </CardDescription>
    </CardHeader>
    <CardContent>
      <StartQuizButton />
    </CardContent>
  </Card>
)

const StartQuizButton = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { sessionId } = oralSessionSummaryRouteApi.useParams()
  const mutation = useStartOralSessionQuiz(user.id)

  const startQuiz = () =>
    mutation.mutate({
      params: { qualificationPathId: selectedPath.id, sessionId },
      payload: { formats: supportedKnowledgeCheckFormats },
    })

  return (
    <Button
      type="button"
      disabled={mutation.isPending}
      onClick={startQuiz}
    >
      {mutation.isPending && <LoaderCircle className="animate-spin" />}
      Sprawdź wiedzę
    </Button>
  )
}

const QuizOfferSkeleton = () => (
  <Card>
    <CardHeader>
      <TextSkeleton
        size="base"
        className="w-44"
      />
      <TextSkeleton
        size="sm"
        lines={2}
        className="max-w-xl"
      />
    </CardHeader>
    <CardContent>
      <Skeleton className="h-9 w-32 rounded-full" />
    </CardContent>
  </Card>
)

type OralSessionQuizChecksProps = { quiz: OralSessionQuiz }

const OralSessionQuizChecks: React.FC<OralSessionQuizChecksProps> = ({ quiz }) => (
  <section
    aria-labelledby="oral-session-quiz-title"
    className="flex flex-col gap-6"
  >
    <div className="flex flex-col gap-1">
      <h2
        id="oral-session-quiz-title"
        className="text-xl font-semibold"
      >
        Sprawdź swoją wiedzę
      </h2>
      <p className="text-muted-foreground text-sm">
        Odpowiedziano {quiz.answeredCount} / {quiz.checkCount}
      </p>
    </div>
    <ol
      aria-labelledby="oral-session-quiz-title"
      className="flex flex-col gap-6"
    >
      <SuspenseQueryWrapper fallback={<OralQuizChecksSkeleton />}>
        <OralQuizChecks quiz={quiz} />
      </SuspenseQueryWrapper>
    </ol>
  </section>
)

type OralQuizChecksProps = { quiz: OralSessionQuiz }

const OralQuizChecks: React.FC<OralQuizChecksProps> = ({ quiz }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseInfiniteQuery
      options={oralQuizChecksInfiniteQueryOptions(apiHttpClient, user.id, {
        params: { qualificationPathId: selectedPath.id, sessionId: quiz.sessionId },
        query: {},
      })}
      isDataEmpty={data => data.pages.every(page => page.data.length === 0)}
      noDataFallback={null}
    >
      {({ data, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage }) => (
        <>
          {data.pages
            .flatMap(page => page.data)
            .map(check => (
              <li key={check.position}>
                <OralQuizCheckCard
                  quiz={quiz}
                  check={check}
                />
              </li>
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
  )
}

type OralQuizCheckCardProps = { quiz: OralSessionQuiz; check: OralQuizCheck }

const OralQuizCheckCard: React.FC<OralQuizCheckCardProps> = ({ quiz, check }) => (
  <Card>
    <CardHeader className="gap-4">
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-4">
        <CardDescription>
          Pytanie {check.position} z {quiz.checkCount}
        </CardDescription>
        {check.result !== null && (
          <QuestionReportDialog
            trigger={
              <Button
                variant="outline"
                size="icon-md"
              >
                <Flag />
                <span className="sr-only">Zgłoś błąd</span>
              </Button>
            }
            target={{
              kind: knowledgeCheckRevision,
              revisionId: check.result.knowledgeCheckRevisionId,
            }}
            location={quizLocation}
            locationId={quiz.id}
          />
        )}
      </div>
      <CardTitle className="text-base leading-relaxed font-medium">
        <h3>{check.prompt}</h3>
      </CardTitle>
    </CardHeader>
    <CardContent>
      <OralQuizCheckForm
        quiz={quiz}
        check={check}
      />
    </CardContent>
  </Card>
)

const OralQuizChecksSkeleton = () =>
  [0, 1].map(check => (
    <li key={check}>
      <Card>
        <CardHeader className="gap-4">
          <div className="flex min-h-8 items-center">
            <TextSkeleton
              size="sm"
              className="w-24"
            />
          </div>
          <TextSkeleton
            size="base"
            leading="relaxed"
            className="max-w-96"
          />
        </CardHeader>
        <CardContent>
          <SessionAnswerFormSkeleton />
        </CardContent>
      </Card>
    </li>
  ))
