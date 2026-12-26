import type { SessionQuestion } from '@inzpro/api-contracts/modules/written-study/responses'
import { sessionQueryOptions } from '@inzpro/queries/modules/written-study/queries'
import { queryOptions } from '@tanstack/react-query'
import { Match } from 'effect'
import type React from 'react'
import { RecoveringQuery } from '~platform/components/RecoveringQuery'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import {
  sessionWithdrawalNotice,
  questionWithdrawn,
  remainingWithdrawn,
} from '~platform/features/learningSession/utils/session'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { RemainingQuestionsWithdrawn, SessionQuestionWithdrawn } from './SessionQuestionWithdrawn'

type SessionWithdrawalNoticeProps = { question: SessionQuestion }

export const SessionWithdrawalNotice: React.FC<SessionWithdrawalNoticeProps> = ({ question }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const options = queryOptions({
    ...sessionQueryOptions(apiHttpClient, user.id, {
      params: { qualificationPathId: selectedPath.id, sessionId: question.sessionId },
    }),
    select: session => sessionWithdrawalNotice(question, session),
  })

  const withoutSession = <WithdrawalNotice notice={sessionWithdrawalNotice(question, undefined)} />

  const withSession = (notice: ReturnType<typeof sessionWithdrawalNotice>) => (
    <WithdrawalNotice notice={notice} />
  )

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

type WithdrawalNoticeProps = { notice: ReturnType<typeof sessionWithdrawalNotice> }

const WithdrawalNotice: React.FC<WithdrawalNoticeProps> = ({ notice }) =>
  Match.value(notice).pipe(
    Match.when(questionWithdrawn, () => <SessionQuestionWithdrawn />),
    Match.when(remainingWithdrawn, () => <RemainingQuestionsWithdrawn />),
    Match.orElse(() => null),
  )
