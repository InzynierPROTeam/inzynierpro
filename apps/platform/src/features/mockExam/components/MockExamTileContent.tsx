import type {
  MockExamAttemptSummary,
  MockExamPreview,
} from '@inzpro/api-contracts/modules/mock-exams/responses'
import { noExamBlueprint } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { finishedAttempt, pausedAttempt } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import {
  mockExamHistoryInfiniteQueryOptions,
  mockExamPreviewQueryOptions,
} from '@inzpro/queries/modules/mock-exams/queries'
import { Button } from '@inzpro/ui/components/button'
import { CardContent, CardDescription, CardFooter } from '@inzpro/ui/components/card'
import { formatDate } from '@inzpro/utils/date'
import { Link } from '@tanstack/react-router'
import type React from 'react'
import {
  SuspenseInfiniteQuery,
  SuspenseQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { SessionTileContentSkeleton } from '~platform/features/learningSession/components/LatestSessionContent'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { unavailableMessages } from '../utils'
import { ResumeMockExamButton } from './ResumeMockExamButton'

export const MockExamTileContent = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const params = { qualificationPathId: selectedPath.id }

  return (
    <SuspenseQueryWrapper fallback={<SessionTileContentSkeleton actionLabel="Zacznij egzamin" />}>
      <SuspenseQuery
        options={mockExamPreviewQueryOptions(apiHttpClient, user.id, { params })}
        isDataEmpty={() => false}
      >
        {preview => (
          <SuspenseInfiniteQuery
            options={mockExamHistoryInfiniteQueryOptions(apiHttpClient, user.id, {
              params,
              query: {},
            })}
            isDataEmpty={() => false}
          >
            {({ data }) => (
              <MockExamContent
                preview={preview}
                latestAttempt={data.pages[0]?.data[0]}
              />
            )}
          </SuspenseInfiniteQuery>
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

type MockExamContentProps = {
  preview: MockExamPreview
  latestAttempt: MockExamAttemptSummary | undefined
}

const MockExamContent: React.FC<MockExamContentProps> = ({ preview, latestAttempt }) => {
  if (preview.unfinishedAttempt !== null) {
    return (
      <>
        <CardContent className="flex flex-col gap-2">
          <p className="font-medium">
            {preview.unfinishedAttempt.status === pausedAttempt
              ? 'Egzamin wstrzymany'
              : 'Egzamin w trakcie'}
          </p>
          <CardDescription>
            Rozpoczęty {formatDate(preview.unfinishedAttempt.startedAt)}. Wróć i dokończ odpowiedzi.
          </CardDescription>
        </CardContent>
        <CardFooter className="mt-auto *:flex-1">
          <ResumeMockExamButton attemptId={preview.unfinishedAttempt.id} />
        </CardFooter>
      </>
    )
  }

  if (preview.unavailableReason !== null || preview.blueprint === null) {
    return (
      <>
        <CardContent>
          <CardDescription>
            {preview.unavailableReason === null
              ? unavailableMessages[noExamBlueprint]
              : unavailableMessages[preview.unavailableReason]}
          </CardDescription>
        </CardContent>
        <CardFooter className="mt-auto *:flex-1">
          <Button disabled>Zacznij egzamin</Button>
        </CardFooter>
      </>
    )
  }

  const { blueprint } = preview

  if (latestAttempt === undefined) {
    return (
      <>
        <CardContent className="flex flex-col gap-2">
          <p className="font-medium">Przed Tobą pierwszy egzamin</p>
          <CardDescription>
            {blueprint.questionCount} pytań • {blueprint.durationMinutes} min • zaliczenie od{' '}
            {blueprint.passThreshold} poprawnych odpowiedzi.
          </CardDescription>
        </CardContent>
        <CardFooter className="mt-auto *:flex-1">
          <StartMockExamButton>Zacznij pierwszy egzamin</StartMockExamButton>
        </CardFooter>
      </>
    )
  }

  return (
    <>
      <CardContent className="flex flex-col gap-2">
        <p className="font-medium">{latestAttemptTitle(latestAttempt)}</p>
        <CardDescription>
          Ostatnie podejście: {formatDate(latestAttempt.startedAt)}
          {latestAttempt.result !== null &&
            ` • ${latestAttempt.result.correct} poprawnych • ${latestAttempt.result.percent}%`}
        </CardDescription>
      </CardContent>
      <CardFooter className="mt-auto flex flex-wrap gap-2 *:flex-1">
        <StartMockExamButton>Zacznij kolejny egzamin</StartMockExamButton>
        {latestAttempt.status === finishedAttempt ? (
          <Button
            variant="ghost"
            nativeButton={false}
            render={
              <Link
                to="/egzamin-probny/podejscie/$attemptId/podsumowanie"
                params={{ attemptId: latestAttempt.id }}
              />
            }
          >
            Zobacz wynik
          </Button>
        ) : (
          <Button
            variant="ghost"
            nativeButton={false}
            render={<Link to="/egzamin-probny" />}
          >
            Historia egzaminów
          </Button>
        )}
      </CardFooter>
    </>
  )
}

const latestAttemptTitle = (attempt: MockExamAttemptSummary) => {
  if (attempt.result === null) {
    return 'Ostatni egzamin został przerwany'
  }

  if (attempt.result.passed === null) {
    return 'Ostatni egzamin zakończony'
  }

  return attempt.result.passed ? 'Ostatni egzamin zaliczony' : 'Ostatni egzamin niezaliczony'
}

type StartMockExamButtonProps = { children: React.ReactNode }

const StartMockExamButton: React.FC<StartMockExamButtonProps> = ({ children }) => (
  <Button
    nativeButton={false}
    render={<Link to="/egzamin-probny/start" />}
  >
    {children}
  </Button>
)
