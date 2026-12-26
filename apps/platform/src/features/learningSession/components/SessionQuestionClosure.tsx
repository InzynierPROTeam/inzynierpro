import type { SessionQuestion } from '@inzpro/api-contracts/modules/written-study/responses'
import { endedStudySession } from '@inzpro/domain/modules/learning/study-session'
import { sessionQueryOptions } from '@inzpro/queries/modules/written-study/queries'
import type React from 'react'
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

  const isClosedByQuestion = question.answer !== null || question.isWithdrawn
  const withoutSession = children(isClosedByQuestion)

  return (
    <SuspenseQueryWrapper
      fallback={withoutSession}
      errorFallback={() => withoutSession}
    >
      <SuspenseQuery
        options={{
          ...sessionQueryOptions(apiHttpClient, user.id, {
            params: { qualificationPathId: selectedPath.id, sessionId: question.sessionId },
          }),
          select: session => session?.status === endedStudySession,
        }}
        isDataEmpty={() => false}
      >
        {isEnded => children(isClosedByQuestion || isEnded)}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
