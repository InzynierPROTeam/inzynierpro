import type { SessionQuestion } from '@inzpro/api-contracts/modules/written-study/responses'
import { endedStudySession } from '@inzpro/domain/modules/learning/study-session'
import { sessionQueryOptions } from '@inzpro/queries/modules/written-study/queries'
import { queryOptions } from '@tanstack/react-query'
import type React from 'react'
import { RecoveringQuery } from '~platform/components/RecoveringQuery'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

type SessionQuestionClosureProps = {
  question: Pick<SessionQuestion, 'sessionId' | 'answer' | 'isWithdrawn'>
  children: (isClosed: boolean) => React.ReactNode
}

export const SessionQuestionClosure: React.FC<SessionQuestionClosureProps> = ({
  question,
  children,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const options = queryOptions({
    ...sessionQueryOptions(apiHttpClient, user.id, {
      params: { qualificationPathId: selectedPath.id, sessionId: question.sessionId },
    }),
    select: session => session?.status === endedStudySession,
  })

  const isClosedByQuestion = question.answer !== null || question.isWithdrawn
  const withoutSession = children(isClosedByQuestion)
  const withSession = (isEnded: boolean) => children(isClosedByQuestion || isEnded)

  return (
    <SuspenseQueryWrapper
      fallback={withoutSession}
      errorFallback={() => (
        <RecoveringQuery
          options={options}
          fallback={withoutSession}
        >
          {withSession}
        </RecoveringQuery>
      )}
    >
      <SuspenseQuery
        options={options}
        isDataEmpty={() => false}
      >
        {withSession}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
