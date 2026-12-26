import { addWarsawDays, warsawStartOfDay } from '@inzpro/utils/date'
import type { DateTime } from 'effect'

export type StudyDay = {
  readonly start: DateTime.Utc
  readonly end: DateTime.Utc
}

export type StudyMoment = {
  readonly at: DateTime.Utc
  readonly today: StudyDay
}

export const studyDayOf = (at: DateTime.Utc): StudyDay => ({
  start: warsawStartOfDay(at),
  end: addWarsawDays(at, 1),
})

export const studyMomentAt = (at: DateTime.Utc): StudyMoment => ({ at, today: studyDayOf(at) })
