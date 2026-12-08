import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { currentSessionQueryOptions } from '@inzpro/queries/modules/identity/queries'
import { Button } from '@inzpro/ui/components/button'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { apiHttpClient } from '~platform/lib/api-client'

import type { SessionStepValues } from '../validation'
import type { SessionStepSubmit } from './SessionStep'
import { SignInStartButton } from './SignInStartButton'

type PublicStartButtonProps = {
  sessionId: ExamSessionId | undefined
  pending: boolean
  submit: SessionStepSubmit
  onStart: (selection: SessionStepValues, userId: UserId) => Promise<void>
}

export const PublicStartButton: React.FC<PublicStartButtonProps> = ({
  pending,
  sessionId,
  submit,
  onStart,
}) => (
  <SuspenseQueryWrapper
    fallback={<PublicStartButtonSkeleton />}
    errorFallback={() => <SignInStartButton sessionId={sessionId} />}
  >
    <SuspenseQuery
      options={currentSessionQueryOptions(apiHttpClient)}
      isDataEmpty={session => session === null}
      noDataFallback={<SignInStartButton sessionId={sessionId} />}
    >
      {session => (
        <SignedInStartButton
          userId={session.user.id}
          pending={pending}
          submit={submit}
          onStart={onStart}
        />
      )}
    </SuspenseQuery>
  </SuspenseQueryWrapper>
)

const PublicStartButtonSkeleton = () => (
  <Button
    type="submit"
    disabled
  >
    Rozpocznij
  </Button>
)

type SignedInStartButtonProps = Omit<PublicStartButtonProps, 'sessionId'> & { userId: UserId }

const SignedInStartButton: React.FC<SignedInStartButtonProps> = ({
  userId,
  pending,
  submit,
  onStart,
}) => {
  const start = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    void submit(selection => onStart(selection, userId))
  }

  return (
    <Button
      type="submit"
      disabled={pending}
      onClick={start}
    >
      Rozpocznij
    </Button>
  )
}
