import type { UserQualificationPath } from '@inzpro/api-contracts/modules/preparation/responses'
import type { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { oralExamAccess, writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { getDaysUntil } from '@inzpro/utils/date'
import { hasExamAccess } from '@inzpro/utils/exam-access'
import { getRouteApi } from '@tanstack/react-router'

export const startPageRouteApi = getRouteApi('/(app)/_authenticated/_onboarded/start')

type ExamDate = {
  readonly label: string
  readonly date: UtcIsoDateTime
  readonly confirmed: boolean
}

export const examDatesOf = (path: UserQualificationPath): ReadonlyArray<ExamDate> => [
  ...(hasExamAccess(path.accessScope, writtenExamAccess)
    ? [
        {
          label: 'Egzamin pisemny',
          date: path.goal.writtenAt,
          confirmed: path.goal.sessionIsConfirmed,
        },
      ]
    : []),
  ...(hasExamAccess(path.accessScope, oralExamAccess)
    ? [
        {
          label: path.goal.oralExamDate === null ? 'Orientacyjny termin ustnego' : 'Egzamin ustny',
          date: path.goal.oralExamDate ?? path.goal.oralPlanningAt,
          confirmed: path.goal.oralExamDate !== null,
        },
      ]
    : []),
]

export const hasPassedExam = (path: UserQualificationPath) =>
  examDatesOf(path).some(({ date }) => getDaysUntil(date) < 0)

export const nextExamDateOf = (path: UserQualificationPath) =>
  examDatesOf(path).find(({ date }) => getDaysUntil(date) >= 0)
