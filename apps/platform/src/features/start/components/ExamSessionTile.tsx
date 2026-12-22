import { useCurrentTime } from '@inzpro/react-utils/current-time'
import { CardContent, CardDescription } from '@inzpro/ui/components/card'
import { formatDate, formatRelativeDate } from '@inzpro/utils/date'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { hasPassedExam, upcomingExamDatesOf } from '../utils'
import { ExamFeedbackHint } from './ExamFeedbackHint'
import { StartLinkTile } from './StartLinkTile'

export const ExamSessionTile = () => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()
  const now = useCurrentTime()
  const [nextExam, ...otherExams] = upcomingExamDatesOf(selectedPath, now)

  return (
    <StartLinkTile
      title={selectedPath.goal.sessionName}
      heading="h2"
      background="gradient-brand"
      to="/twoja-sesja"
      className="col-span-3 @max-3xl:col-span-6 @max-xs:col-span-full"
    >
      <CardContent className="flex flex-col gap-1">
        {nextExam === undefined ? (
          <p className="text-lg font-semibold">Egzamin za Tobą!</p>
        ) : (
          <>
            <p className="text-lg font-semibold">
              {!nextExam.confirmed && '~'}
              {formatRelativeDate(nextExam.date, now)}
            </p>
            {[nextExam, ...otherExams].map(exam => (
              <CardDescription
                key={exam.label}
                className="text-xs text-current/70"
              >
                {exam.label}: {formatDate(exam.date)}
              </CardDescription>
            ))}
          </>
        )}
        {hasPassedExam(selectedPath, now) && <ExamFeedbackHint />}
      </CardContent>
    </StartLinkTile>
  )
}
