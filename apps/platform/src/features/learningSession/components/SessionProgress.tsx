import type { StudySessionProgress } from '@inzpro/api-contracts/modules/learning/responses'
import { Progress, ProgressLabel, ProgressValue } from '@inzpro/ui/components/progress'
import type React from 'react'

type SessionProgressProps = {
  progress: Pick<StudySessionProgress, 'answered' | 'total' | 'percent'>
  variant?: React.ComponentProps<typeof Progress>['variant']
}

export const SessionProgress: React.FC<SessionProgressProps> = ({ progress, variant }) => (
  <Progress
    value={progress.percent}
    size="sm"
    variant={variant}
  >
    <ProgressLabel>
      Odpowiedziano {progress.answered} / {progress.total}
    </ProgressLabel>
    <ProgressValue />
  </Progress>
)
