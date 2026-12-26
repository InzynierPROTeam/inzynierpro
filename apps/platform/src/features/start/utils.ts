import type { DailyPlanSettings } from '@inzpro/api-contracts/modules/daily-plan/responses'
import type { UserQualificationPath } from '@inzpro/api-contracts/modules/preparation/responses'
import type { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import {
  dailyCountPlanPreference,
  defaultPlanPreference,
  targetDatePlanPreference,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import { oralExamAccess, writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { type DateInput, formatDate, getDaysUntil } from '@inzpro/utils/date'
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
          label: 'Pisemny',
          date: path.goal.writtenAt,
          confirmed: path.goal.sessionIsConfirmed,
        },
      ]
    : []),
  ...(hasExamAccess(path.accessScope, oralExamAccess)
    ? [
        {
          label: path.goal.oralExamDate === null ? 'Orientacyjny termin ustnego' : 'Ustny',
          date: path.goal.oralExamDate ?? path.goal.oralPlanningAt,
          confirmed: path.goal.oralExamDate !== null,
        },
      ]
    : []),
]

export const hasPassedExam = (path: UserQualificationPath, now: DateInput) =>
  examDatesOf(path).some(({ date }) => getDaysUntil(date, now) < 0)

export const upcomingExamDatesOf = (path: UserQualificationPath, now: DateInput) =>
  examDatesOf(path)
    .filter(({ date }) => getDaysUntil(date, now) >= 0)
    .filter(({ confirmed }, index) => index === 0 || confirmed)

export const planPreferenceDescription = ({ preference }: DailyPlanSettings) => {
  switch (preference.mode) {
    case defaultPlanPreference:
      return 'Plan domyślny: materiał kończysz tydzień przed egzaminem.'
    case targetDatePlanPreference:
      return `Własny termin: materiał kończysz ${formatDate(preference.targetDate)}.`
    case dailyCountPlanPreference:
      return `Stała liczba pytań: ${preference.dailyQuestionCount} dziennie.`
  }
}
