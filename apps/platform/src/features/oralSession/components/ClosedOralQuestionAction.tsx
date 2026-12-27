import type {
  OralSessionQuestion,
  OralStudySession,
} from '@inzpro/api-contracts/modules/oral-study/responses'
import { endedStudySession, hasOpenQuestions } from '@inzpro/domain/modules/learning/study-session'
import { oralSessionQueryOptions } from '@inzpro/queries/modules/oral-study/queries'
import { Button } from '@inzpro/ui/components/button'
import { Link } from '@tanstack/react-router'
import { LoaderCircle } from 'lucide-react'
import type React from 'react'
import { RecoveringQuery } from '~platform/components/RecoveringQuery'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { useEndOralSessionMutation } from '../hooks/useEndOralSessionMutation'

type ClosedOralQuestionActionProps = { sessionId: OralSessionQuestion['sessionId'] }

export const ClosedOralQuestionAction: React.FC<ClosedOralQuestionActionProps> = ({
  sessionId,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const options = oralSessionQueryOptions(apiHttpClient, user.id, {
    params: { qualificationPathId: selectedPath.id, sessionId },
  })

  const stepButton = (session: OralStudySession | null) =>
    session === null ? null : <SessionStepButton session={session} />

  return (
    <SuspenseQueryWrapper
      errorFallback={() => (
        <RecoveringQuery
          options={options}
          fallback={null}
        >
          {stepButton}
        </RecoveringQuery>
      )}
    >
      <SuspenseQuery
        options={options}
        isDataEmpty={session => session === null}
        noDataFallback={null}
      >
        {stepButton}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

type SessionStepButtonProps = { session: OralStudySession }

const SessionStepButton: React.FC<SessionStepButtonProps> = ({ session }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const ending = useEndOralSessionMutation(user.id)
  const sessionId = session.id

  const endSession = () =>
    ending.mutate({ params: { qualificationPathId: selectedPath.id, sessionId } })

  if (session.status === endedStudySession) {
    return (
      <Button
        className="w-full max-w-md self-center"
        render={
          <Link
            to="/ustny/sesja/$sessionId/podsumowanie"
            params={{ sessionId }}
            replace
          />
        }
      >
        Zobacz podsumowanie
      </Button>
    )
  }

  if (!hasOpenQuestions(session.progress)) {
    return (
      <Button
        className="w-full max-w-md self-center"
        disabled={ending.isPending}
        onClick={endSession}
      >
        {ending.isPending && <LoaderCircle className="animate-spin" />}
        Zobacz podsumowanie
      </Button>
    )
  }

  return (
    <Button
      className="w-full max-w-md self-center"
      render={
        <Link
          to="/ustny/sesja/$sessionId/$questionNumber"
          params={{ sessionId, questionNumber: session.progress.currentQuestion }}
          resetScroll={false}
          replace
        />
      }
    >
      Następne pytanie
    </Button>
  )
}
