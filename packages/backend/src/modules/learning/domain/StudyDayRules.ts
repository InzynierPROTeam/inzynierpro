import { addWarsawDays, warsawStartOfDay } from '@inzpro/utils/date'
import { type DateTime } from 'effect'
import type { StudyDay, StudyMoment } from '~backend/modules/learning/domain/ReviewStateModel.js'

export const studyDayOf = (at: DateTime.Utc): StudyDay => ({
  start: warsawStartOfDay(at),
  end: addWarsawDays(at, 1),
})

export const studyMomentAt = (at: DateTime.Utc): StudyMoment => ({ at, today: studyDayOf(at) })
