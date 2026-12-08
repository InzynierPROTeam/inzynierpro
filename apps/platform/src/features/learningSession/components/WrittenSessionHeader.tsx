import type { GetSessionRes } from '@inzpro/api-client/modules/written-study'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { sessionQueryOptions } from '@inzpro/queries/modules/written-study/queries'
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
import { sessionQuestionRouteApi } from '~platform/features/learningSession/utils/session'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { useIsScrolledUnderHeader } from '~platform/hooks/useIsScrolledUnderHeader'
import { apiHttpClient } from '~platform/lib/api-client'

import { SessionProgress } from './SessionProgress'

export const WrittenSessionHeader = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { sessionId } = sessionQuestionRouteApi.useParams()

  return (
    <SuspenseQueryWrapper fallback={<SessionHeaderSkeleton />}>
      <SuspenseQuery
        options={sessionQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id, sessionId },
        })}
        isDataEmpty={session => session === null}
        noDataFallback={null}
      >
        {session => <WrittenSessionHeaderContent session={session} />}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

type WrittenSessionHeaderContentProps = { session: NonNullable<GetSessionRes> }

const WrittenSessionHeaderContent: React.FC<WrittenSessionHeaderContentProps> = ({ session }) => {
  const { questionNumber } = sessionQuestionRouteApi.useParams()
  const [observeNav, isNavScrolledUnder] = useIsScrolledUnderHeader()
  const { total } = session.progress

  const previous = questionNumber > 1 && questionLink(session.id, questionNumber - 1)
  const next = questionNumber < total && questionLink(session.id, questionNumber + 1)

  return (
    <SessionHeader>
      <SessionHeaderNav
        ref={observeNav}
        aria-label="Pytania sesji"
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
      <SessionProgress progress={session.progress} />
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

const questionLink = (sessionId: NonNullable<GetSessionRes>['id'], questionNumber: number) =>
  ({
    to: '/pisemny/sesja/$sessionId/$questionNumber',
    params: { sessionId, questionNumber: SessionQuestionPosition.make(questionNumber) },
    resetScroll: false,
    replace: true,
    preload: 'render',
  }) as const
