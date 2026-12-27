import { Button } from '@inzpro/ui/components/button'
import { Pause, Play } from 'lucide-react'

import { usePauseAttempt, useResumeAttempt } from '../hooks/useChangeAttemptPauseMutation'
import { attemptQuestionRouteApi } from '../utils'

export const PauseAttemptButton = () => {
  const { attemptId } = attemptQuestionRouteApi.useParams()
  const pause = usePauseAttempt(attemptId)

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="Wstrzymaj egzamin"
      disabled={pause.isPending}
      onClick={pause.change}
    >
      <Pause />
    </Button>
  )
}

export const ResumeAttemptButton = () => {
  const { attemptId } = attemptQuestionRouteApi.useParams()
  const resume = useResumeAttempt(attemptId)

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="Wznów egzamin"
      disabled={resume.isPending}
      onClick={resume.change}
    >
      <Play />
    </Button>
  )
}
