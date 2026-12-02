import {
  type ExamAccessScope,
  type ExamPart,
  examPartValues,
  includesExamPart,
  writtenExamAccess,
} from '@inzpro/domain/modules/preparation/exam-access'
import { addWarsawDays, warsawStartOfDay } from '@inzpro/utils/date'
import { DateTime, Option } from 'effect'

export type ExamFeedbackDates = {
  readonly writtenAt: DateTime.Utc
  readonly oralExamDate: Option.Option<DateTime.Utc>
  readonly oralWindowLastDay: Option.Option<DateTime.Utc>
}

const firstDayAfterExam = (part: ExamPart, dates: ExamFeedbackDates): Option.Option<DateTime.Utc> =>
  part === writtenExamAccess
    ? Option.some(warsawStartOfDay(dates.writtenAt))
    : Option.orElse(Option.map(dates.oralExamDate, warsawStartOfDay), () =>
        Option.map(dates.oralWindowLastDay, lastDay => addWarsawDays(lastDay, 1)),
      )

export const examPartsAfterExam = (
  accessScope: ExamAccessScope,
  dates: ExamFeedbackDates,
  now: DateTime.Utc,
): ReadonlyArray<ExamPart> =>
  examPartValues.filter(
    part =>
      includesExamPart(accessScope, part) &&
      Option.exists(
        firstDayAfterExam(part, dates),
        firstDay => !DateTime.isLessThan(warsawStartOfDay(now), firstDay),
      ),
  )
