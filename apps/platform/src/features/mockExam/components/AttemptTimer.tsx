import type { MockExamAttempt } from '@inzpro/api-contracts/modules/mock-exams/responses'
import { mockExamKeys } from '@inzpro/queries/modules/mock-exams/keys'
import { formatDuration, getRemainingDuration } from '@inzpro/utils/date'
import { useQueryClient } from '@tanstack/react-query'
import { Duration } from 'effect'
import { Pause, Timer } from 'lucide-react'
import type React from 'react'
import { Countdown } from '~platform/components/Countdown'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

type AttemptTimerProps = { attempt: MockExamAttempt }

export const AttemptTimer: React.FC<AttemptTimerProps> = ({ attempt }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const client = useQueryClient()

  const refreshAttempt = () =>
    void client.invalidateQueries({ queryKey: mockExamKeys.path(user.id, selectedPath.id) })

  return (
    <p
      role="timer"
      aria-label="Pozostały czas"
      className="flex items-center gap-1.5 font-medium tabular-nums"
    >
      <Timer
        aria-hidden
        className="size-4"
      />
      <Countdown
        remaining={getRemainingDuration(attempt.deadline, attempt.serverTime)}
        onFinish={refreshAttempt}
      />
    </p>
  )
}

export const PausedAttemptTimer: React.FC<AttemptTimerProps> = ({ attempt }) => (
  <p
    role="timer"
    aria-label="Pozostały czas, wstrzymany"
    className="text-muted-foreground flex items-center gap-1.5 font-medium tabular-nums"
  >
    <Pause
      aria-hidden
      className="size-4"
    />
    {formatDuration(
      Duration.seconds(
        Math.ceil(Duration.toSeconds(getRemainingDuration(attempt.deadline, attempt.serverTime))),
      ),
    )}
  </p>
)
