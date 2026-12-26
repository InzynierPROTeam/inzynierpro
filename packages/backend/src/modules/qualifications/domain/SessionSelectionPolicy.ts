import {
  type ExamAccessScope,
  includesExamPart,
  writtenExamAccess,
} from '@inzpro/domain/modules/preparation/exam-access'
import { warsawStartOfDay } from '@inzpro/utils/date'
import type { DateTime } from 'effect'

import { type FirstExam, oralFirstExam, writtenFirstExam } from './ExamSession.js'

export type SessionSelectionCriteria = {
  readonly firstExam: FirstExam
  readonly selectionClosesAfter: DateTime.Utc
  readonly firstExamNotBefore: DateTime.Utc
}

export const selectionCriteria = (
  accessScope: ExamAccessScope,
  now: DateTime.Utc,
): SessionSelectionCriteria => ({
  firstExam: includesExamPart(accessScope, writtenExamAccess) ? writtenFirstExam : oralFirstExam,
  selectionClosesAfter: now,
  firstExamNotBefore: warsawStartOfDay(now),
})
