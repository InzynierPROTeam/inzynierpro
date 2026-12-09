import type { MockExamPreview } from '@inzpro/api-contracts/modules/mock-exams/responses'
import type { MockExamUnavailableReason } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import type { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { mockExamPreviewQueryOptions } from '@inzpro/queries/modules/mock-exams/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@inzpro/ui/components/empty'
import { Clock, List, Target } from 'lucide-react'
import type React from 'react'
import { BackLink } from '~platform/components/BackLink'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import {
  SessionDetail,
  SessionDetailContent,
  SessionDetailIcon,
  SessionDetailLabel,
  SessionDetails,
  SessionDetailSkeleton,
  SessionDetailValue,
  SessionPathDetail,
} from '~platform/features/learningSession/components/SessionDetails'
import { SessionPreviewFooter } from '~platform/features/learningSession/components/SessionPreviewFooter'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { unavailableMessages } from '../utils'
import { ResumeMockExamButton } from './ResumeMockExamButton'
import { StartMockExamButton } from './StartMockExamButton'

export const MockExamPreviewSection = () => (
  <section className="app-layout-section @container gap-8">
    <BackLink fallback={{ to: '/pisemny/egzamin' }} />
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Egzamin</h1>
        </CardTitle>
        <CardDescription>Poprawne odpowiedzi zobaczysz po zakończeniu podejścia.</CardDescription>
      </CardHeader>
      <SuspenseQueryWrapper fallback={<MockExamPreviewSkeleton />}>
        <MockExamPreviewContent />
      </SuspenseQueryWrapper>
    </Card>
  </section>
)

const MockExamPreviewContent = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      options={mockExamPreviewQueryOptions(apiHttpClient, user.id, {
        params: { qualificationPathId: selectedPath.id },
      })}
      isDataEmpty={() => false}
    >
      {preview => <MockExamPreviewState preview={preview} />}
    </SuspenseQuery>
  )
}

type MockExamPreviewStateProps = { preview: MockExamPreview }

const MockExamPreviewState = ({ preview }: MockExamPreviewStateProps) => {
  const { unfinishedAttempt, unavailableReason } = preview

  if (unfinishedAttempt !== null && unfinishedAttempt.retryOf !== null) {
    return <MockExamRetryPreview attemptId={unfinishedAttempt.id} />
  }

  if (unfinishedAttempt === null && unavailableReason !== null) {
    return <MockExamUnavailable reason={unavailableReason} />
  }

  return <MockExamPreviewDetails preview={preview} />
}

type MockExamRetryPreviewProps = { attemptId: MockExamAttemptId }

const MockExamRetryPreview = ({ attemptId }: MockExamRetryPreviewProps) => (
  <>
    <CardContent className="flex flex-col gap-2">
      <h2 className="font-semibold">Egzamin aż do skutku</h2>
      <p className="text-muted-foreground text-sm">
        Masz rozpoczętą powtórkę pytań z poprzedniego podejścia.
      </p>
    </CardContent>
    <SessionPreviewFooter>
      <ResumeMockExamButton attemptId={attemptId} />
    </SessionPreviewFooter>
  </>
)

const MockExamPreviewDetails: React.FC<MockExamPreviewStateProps> = ({
  preview: { blueprint, unfinishedAttempt },
}) => (
  <>
    {blueprint !== null && (
      <CardContent>
        <SessionDetails>
          <SessionPathDetail />
          <SessionDetail>
            <SessionDetailIcon>
              <Clock />
            </SessionDetailIcon>
            <SessionDetailContent>
              <SessionDetailLabel>Czas</SessionDetailLabel>
              <SessionDetailValue>{blueprint.durationMinutes} min</SessionDetailValue>
            </SessionDetailContent>
          </SessionDetail>
          <SessionDetail>
            <SessionDetailIcon>
              <List />
            </SessionDetailIcon>
            <SessionDetailContent>
              <SessionDetailLabel>Liczba pytań</SessionDetailLabel>
              <SessionDetailValue>{blueprint.questionCount}</SessionDetailValue>
            </SessionDetailContent>
          </SessionDetail>
          <SessionDetail>
            <SessionDetailIcon>
              <Target />
            </SessionDetailIcon>
            <SessionDetailContent>
              <SessionDetailLabel>Próg zaliczenia</SessionDetailLabel>
              <SessionDetailValue>
                {blueprint.passThreshold} z {blueprint.questionCount} poprawnych odpowiedzi
              </SessionDetailValue>
            </SessionDetailContent>
          </SessionDetail>
        </SessionDetails>
      </CardContent>
    )}
    <SessionPreviewFooter>
      {unfinishedAttempt === null ? (
        <StartMockExamButton />
      ) : (
        <ResumeMockExamButton attemptId={unfinishedAttempt.id} />
      )}
    </SessionPreviewFooter>
  </>
)

const MockExamPreviewSkeleton = () => (
  <>
    <CardContent>
      <SessionDetails>
        <SessionPathDetail />
        <SessionDetailSkeleton />
        <SessionDetailSkeleton />
        <SessionDetailSkeleton />
      </SessionDetails>
    </CardContent>
    <SessionPreviewFooter>
      <Button disabled>Rozpocznij egzamin</Button>
    </SessionPreviewFooter>
  </>
)

type MockExamUnavailableProps = { reason: MockExamUnavailableReason }

const MockExamUnavailable: React.FC<MockExamUnavailableProps> = ({ reason }) => (
  <CardContent>
    <Empty>
      <EmptyHeader>
        <EmptyTitle>
          <h2>Egzamin niedostępny</h2>
        </EmptyTitle>
        <EmptyDescription>{unavailableMessages[reason]}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  </CardContent>
)
