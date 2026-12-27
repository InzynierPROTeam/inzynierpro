import type {
  SessionQuestion,
  StudySession,
} from '@inzpro/api-contracts/modules/written-study/responses'
import { nextQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { sessionQueryOptions } from '@inzpro/queries/modules/written-study/queries'
import { Button } from '@inzpro/ui/components/button'
import { useIsMutating } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { LoaderCircle } from 'lucide-react'
import type React from 'react'
import { RecoveringQuery } from '~platform/components/RecoveringQuery'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import {
  sessionNextStep,
  endStep,
  summaryStep,
} from '~platform/features/learningSession/utils/session'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { useEndSessionMutation } from '../hooks/useEndSessionMutation'
import { recordAssistanceMutationKey } from '../hooks/useRecordSessionAssistanceMutation'

type SessionAnswerActionsProps = {
  question: SessionQuestion
  isClosed: boolean
  isSubmitting: boolean
}

export const SessionAnswerActions: React.FC<SessionAnswerActionsProps> = ({
  question,
  isClosed,
  isSubmitting,
}) => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()

  const isRecordingAssistance =
    useIsMutating({
      mutationKey: recordAssistanceMutationKey({
        params: {
          qualificationPathId: selectedPath.id,
          sessionId: question.sessionId,
          position: question.position,
        },
      }),
    }) > 0

  if (isClosed) {
    return <NextQuestionButton question={question} />
  }

  return (
    <Button
      type="submit"
      disabled={isSubmitting || isRecordingAssistance}
    >
      {isSubmitting && <LoaderCircle className="animate-spin" />}
      Sprawdź
    </Button>
  )
}

type NextQuestionButtonProps = { question: SessionQuestion }

const NextQuestionButton: React.FC<NextQuestionButtonProps> = ({ question }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const options = sessionQueryOptions(apiHttpClient, user.id, {
    params: { qualificationPathId: selectedPath.id, sessionId: question.sessionId },
  })

  const stepButton = (session: StudySession | null) =>
    session === null ? null : (
      <SessionStepButton
        question={question}
        session={session}
      />
    )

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

type SessionStepButtonProps = NextQuestionButtonProps & { session: StudySession }

const SessionStepButton: React.FC<SessionStepButtonProps> = ({ question, session }) => {
  const step = sessionNextStep(question.position, session)

  if (step === summaryStep) {
    return (
      <Button
        render={
          <Link
            to="/pisemny/sesja/$sessionId/podsumowanie"
            params={{ sessionId: question.sessionId }}
            replace
          />
        }
      >
        Zobacz podsumowanie
      </Button>
    )
  }

  if (step === endStep) {
    return <EndSessionButton sessionId={question.sessionId} />
  }

  return (
    <Button
      render={
        <Link
          to="/pisemny/sesja/$sessionId/$questionNumber"
          params={{
            sessionId: question.sessionId,
            questionNumber: nextQuestionPosition(question.position, session.progress.total),
          }}
          resetScroll={false}
          replace
        />
      }
    >
      Następne pytanie
    </Button>
  )
}

type EndSessionButtonProps = { sessionId: SessionQuestion['sessionId'] }

const EndSessionButton: React.FC<EndSessionButtonProps> = ({ sessionId }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const mutation = useEndSessionMutation(user.id)

  const endSession = () =>
    mutation.mutate({ params: { qualificationPathId: selectedPath.id, sessionId } })

  return (
    <Button
      type="button"
      disabled={mutation.isPending}
      onClick={endSession}
    >
      {mutation.isPending && <LoaderCircle className="animate-spin" />}
      Zobacz podsumowanie
    </Button>
  )
}
