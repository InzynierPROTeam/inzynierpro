import type { MockExamAttempt } from '@inzpro/api-contracts/modules/mock-exams/responses'
import {
  abandonedAttempt,
  finishedAttempt,
  inProgressAttempt,
  pausedAttempt,
  timeExpiredAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { latestMockExamAttemptQueryOptions } from '@inzpro/queries/modules/mock-exams/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Link } from '@tanstack/react-router'
import { Match } from 'effect'
import { ChevronRight } from 'lucide-react'
import type React from 'react'
import { BackLink } from '~platform/components/BackLink'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { SessionTileContentError } from '~platform/features/learningSession/components/LatestSessionContent'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { AttemptTimer, PausedAttemptTimer } from './AttemptTimer'
import { ResumeMockExamButton } from './ResumeMockExamButton'

export const LatestMockExamSection = () => (
  <section className="app-layout-section gap-8">
    <BackLink fallback={{ to: '/start' }} />
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Ostatni egzamin</h1>
        </CardTitle>
      </CardHeader>
      <SuspenseQueryWrapper
        fallback={<LatestMockExamSkeleton />}
        errorFallback={({ reset }) => <SessionTileContentError reset={reset} />}
      >
        <LatestMockExamContent />
      </SuspenseQueryWrapper>
    </Card>
  </section>
)

const LatestMockExamContent = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      options={latestMockExamAttemptQueryOptions(apiHttpClient, user.id, {
        params: { qualificationPathId: selectedPath.id },
      })}
      isDataEmpty={(attempt): attempt is null => attempt === null}
      noDataFallback={<FirstMockExamContent />}
    >
      {attempt => <LatestAttempt attempt={attempt} />}
    </SuspenseQuery>
  )
}

type LatestAttemptProps = { attempt: MockExamAttempt }

const LatestAttempt: React.FC<LatestAttemptProps> = ({ attempt }) =>
  Match.value(attempt.status).pipe(
    Match.when(inProgressAttempt, () => <ActiveMockExamContent attempt={attempt} />),
    Match.when(pausedAttempt, () => <PausedMockExamContent attempt={attempt} />),
    Match.when(finishedAttempt, () => <EndedMockExamContent attempt={attempt} />),
    Match.when(abandonedAttempt, () => <AbandonedMockExamContent />),
    Match.exhaustive,
  )

const FirstMockExamContent = () => (
  <>
    <CardContent className="flex flex-col gap-2">
      <h3 className="font-medium">Brak egzaminu</h3>
      <CardDescription>Przed Tobą pierwszy egzamin próbny.</CardDescription>
    </CardContent>
    <CardFooter className="mt-auto *:flex-1">
      <StartMockExamLink>Zacznij pierwszy egzamin</StartMockExamLink>
    </CardFooter>
  </>
)

type AttemptCardContentProps = {
  title: string
  action?: React.ReactNode
  footer: React.ReactNode
  children?: React.ReactNode
}

const AttemptCardContent: React.FC<AttemptCardContentProps> = ({
  title,
  action,
  footer,
  children,
}) => (
  <>
    <CardContent className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h3 className="font-medium">{title}</h3>
        {action}
      </div>
      {children}
    </CardContent>
    <CardFooter className="mt-auto *:flex-1">{footer}</CardFooter>
  </>
)

const ActiveMockExamContent: React.FC<LatestAttemptProps> = ({ attempt }) => (
  <AttemptCardContent
    title="Egzamin trwa"
    footer={<ResumeMockExamButton attemptId={attempt.id} />}
  >
    <AttemptTimer attempt={attempt} />
  </AttemptCardContent>
)

const PausedMockExamContent: React.FC<LatestAttemptProps> = ({ attempt }) => (
  <AttemptCardContent
    title="Egzamin wstrzymany"
    footer={<ResumeMockExamButton attemptId={attempt.id} />}
  >
    <PausedAttemptTimer attempt={attempt} />
  </AttemptCardContent>
)

const EndedMockExamContent: React.FC<LatestAttemptProps> = ({ attempt }) => (
  <AttemptCardContent
    title={attempt.endReason === timeExpiredAttempt ? 'Czas egzaminu minął' : 'Egzamin zakończony'}
    action={<MockExamSummaryLink attempt={attempt} />}
    footer={<StartMockExamLink>Zacznij nowy egzamin</StartMockExamLink>}
  />
)

const AbandonedMockExamContent = () => (
  <AttemptCardContent
    title="Egzamin porzucony"
    footer={<StartMockExamLink>Zacznij nowy egzamin</StartMockExamLink>}
  />
)

const MockExamSummaryLink: React.FC<LatestAttemptProps> = ({ attempt }) => (
  <Link
    to="/egzamin-probny/podejscie/$attemptId/podsumowanie"
    params={{ attemptId: attempt.id }}
    className="group text-muted-foreground flex items-center gap-1 text-sm whitespace-nowrap underline underline-offset-2"
  >
    Zobacz podsumowanie
    <ChevronRight
      aria-hidden="true"
      className="size-4 transition-transform group-hover:translate-x-0.5"
    />
  </Link>
)

type StartMockExamLinkProps = { children: React.ReactNode }

const StartMockExamLink: React.FC<StartMockExamLinkProps> = ({ children }) => (
  <Button
    nativeButton={false}
    render={<Link to="/egzamin-probny/start" />}
  >
    {children}
  </Button>
)

const LatestMockExamSkeleton = () => (
  <>
    <CardContent className="flex flex-col gap-2">
      <TextSkeleton
        size="sm"
        className="w-32"
      />
      <TextSkeleton
        size="base"
        className="w-24"
      />
    </CardContent>
    <CardFooter className="mt-auto *:flex-1">
      <Button disabled>Zacznij nowy egzamin</Button>
    </CardFooter>
  </>
)
