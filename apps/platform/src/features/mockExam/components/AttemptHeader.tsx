import type { MockExamAttempt } from '@inzpro/api-contracts/modules/mock-exams/responses'
import {
  abandonedAttempt,
  AttemptQuestionPosition,
  finishedAttempt,
  inProgressAttempt,
  type MockExamAttemptId,
  pausedAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { mockExamAttemptQueryOptions } from '@inzpro/queries/modules/mock-exams/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Match } from 'effect'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import {
  SessionHeader,
  SessionHeaderNav,
  SessionHeaderNext,
  SessionHeaderPinned,
  SessionHeaderPinnedNext,
  SessionHeaderPinnedPrevious,
  SessionHeaderPinnedTitle,
  SessionHeaderPrevious,
  SessionHeaderSkeleton,
  SessionHeaderTitle,
  SessionPinnedTraverseLink,
  SessionTraverseLink,
} from '~platform/features/learningSession/components/SessionHeader'
import { SessionProgress } from '~platform/features/learningSession/components/SessionProgress'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { useIsScrolledUnderHeader } from '~platform/hooks/useIsScrolledUnderHeader'
import { apiHttpClient } from '~platform/lib/api-client'

import { useLeaveEndedAttempt } from '../hooks/useLeaveEndedAttempt'
import { attemptProgressOf, attemptQuestionRouteApi } from '../utils'
import { AttemptTimer, PausedAttemptTimer } from './AttemptTimer'
import { PauseAttemptButton, ResumeAttemptButton } from './PauseAttemptButton'

export const AttemptHeader = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { attemptId } = attemptQuestionRouteApi.useParams()

  return (
    <SuspenseQueryWrapper fallback={<AttemptHeaderSkeleton />}>
      <SuspenseQuery
        options={mockExamAttemptQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id, attemptId },
        })}
        isDataEmpty={attempt => attempt === null}
        noDataFallback={null}
      >
        {attempt => <AttemptHeaderContent attempt={attempt} />}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

type AttemptHeaderContentProps = { attempt: MockExamAttempt }

const AttemptHeaderContent: React.FC<AttemptHeaderContentProps> = ({ attempt }) => {
  const { questionNumber } = attemptQuestionRouteApi.useParams()
  const [observeNav, isNavScrolledUnder] = useIsScrolledUnderHeader()
  const total = attempt.questionCount

  const previous = questionNumber > 1 && questionLink(attempt.id, questionNumber - 1)
  const next = questionNumber < total && questionLink(attempt.id, questionNumber + 1)

  useLeaveEndedAttempt(attempt)

  return (
    <SessionHeader>
      <SessionHeaderNav
        ref={observeNav}
        aria-label="Przechodzenie między pytaniami"
      >
        <SessionHeaderTitle>
          Pytanie {questionNumber} <span className="text-muted-foreground">z {total}</span>
        </SessionHeaderTitle>
        <SessionHeaderPrevious>
          {previous && (
            <SessionTraverseLink
              key={previous.params.questionNumber}
              direction="previous"
              {...previous}
            />
          )}
        </SessionHeaderPrevious>
        <SessionHeaderNext>
          {next && (
            <SessionTraverseLink
              key={next.params.questionNumber}
              direction="next"
              {...next}
            />
          )}
        </SessionHeaderNext>
      </SessionHeaderNav>
      <div className="flex flex-col gap-3">
        <SessionProgress progress={attemptProgressOf(attempt)} />
        <div className="flex h-7 items-center justify-end gap-2">
          <AttemptClock attempt={attempt} />
        </div>
      </div>
      <SessionHeaderPinned isShown={isNavScrolledUnder}>
        <SessionHeaderPinnedTitle>
          Pytanie {questionNumber} <span className="text-muted-foreground">z {total}</span>
        </SessionHeaderPinnedTitle>
        <SessionHeaderPinnedPrevious>
          {previous && (
            <SessionPinnedTraverseLink
              key={previous.params.questionNumber}
              direction="previous"
              {...previous}
            />
          )}
        </SessionHeaderPinnedPrevious>
        <SessionHeaderPinnedNext>
          {next && (
            <SessionPinnedTraverseLink
              key={next.params.questionNumber}
              direction="next"
              {...next}
            />
          )}
        </SessionHeaderPinnedNext>
      </SessionHeaderPinned>
    </SessionHeader>
  )
}

type AttemptClockProps = { attempt: MockExamAttempt }

const AttemptClock: React.FC<AttemptClockProps> = ({ attempt }) =>
  Match.value(attempt.status).pipe(
    Match.when(inProgressAttempt, () => (
      <>
        <AttemptTimer attempt={attempt} />
        <PauseAttemptButton />
      </>
    )),
    Match.when(pausedAttempt, () => (
      <>
        <PausedAttemptTimer attempt={attempt} />
        <ResumeAttemptButton />
      </>
    )),
    Match.whenOr(finishedAttempt, abandonedAttempt, () => null),
    Match.exhaustive,
  )

const AttemptHeaderSkeleton = () => (
  <div className="flex flex-col gap-3">
    <SessionHeaderSkeleton />
    <div className="flex h-7 items-center justify-end gap-2">
      <TextSkeleton
        size="sm"
        className="w-16"
      />
      <Skeleton className="size-7 rounded-full" />
    </div>
  </div>
)

const questionLink = (attemptId: MockExamAttemptId, questionNumber: number) =>
  ({
    to: '/pisemny/egzamin/podejscie/$attemptId/$questionNumber',
    params: { attemptId, questionNumber: AttemptQuestionPosition.make(questionNumber) },
    resetScroll: false,
    replace: true,
    preload: 'render',
  }) as const
