import type { SessionQuestion } from '@inzpro/api-contracts/modules/written-study/responses'
import { sessionQueryOptions } from '@inzpro/queries/modules/written-study/queries'
import { Match } from 'effect'
import type React from 'react'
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

  const withoutSession = <WithdrawalNotice notice={sessionWithdrawalNotice(question, undefined)} />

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
          select: session => sessionWithdrawalNotice(question, session),
        }}
        isDataEmpty={() => false}
      >
        {notice => <WithdrawalNotice notice={notice} />}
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
