import { CardContent, CardDescription } from '@inzpro/ui/components/card'
import { formatDate, formatRelativeDate } from '@inzpro/utils/date'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { hasPassedExam, nextExamDateOf } from '../utils'
import { ExamFeedbackHint } from './ExamFeedbackHint'
import { StartLinkTile } from './StartLinkTile'

export const ExamSessionTile = () => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()
  const nextExam = nextExamDateOf(selectedPath)

  return (
    <StartLinkTile
      title={selectedPath.goal.sessionName}
      background="gradient-brand"
      to="/twoja-sesja"
    >
      <CardContent className="flex flex-col gap-1">
        {nextExam === undefined ? (
          <p className="text-lg font-semibold">Egzamin za Tobą!</p>
        ) : (
          <>
            <p className="text-lg font-semibold">
              {!nextExam.confirmed && '~'}
              {formatRelativeDate(nextExam.date)}
            </p>
            <CardDescription className="text-xs text-current/70">
              {nextExam.label}: {formatDate(nextExam.date)}
            </CardDescription>
          </>
        )}
        {hasPassedExam(selectedPath) && <ExamFeedbackHint />}
      </CardContent>
    </StartLinkTile>
  )
}
