import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  newQuestion,
  type QuestionChange,
  updatedQuestion,
  withdrawnQuestion,
} from '@inzpro/domain/modules/material-updates/material-update'
import {
  type ExamAccessScope,
  includesExamPart,
  oralExamAccess,
  writtenExamAccess,
} from '@inzpro/domain/modules/preparation/exam-access'
import { toWarsawZoned } from '@inzpro/utils/date'
import { Array as Arr, DateTime, Option, Order, Record as Rec } from 'effect'

import {
  type ChangedQuestion,
  initialPublication,
  type MaterialChanges,
  materialUpdateRunHour,
  type QuestionChangeCounts,
  type QuestionEvent,
  revisionWithdrawal,
  substantivePublication,
} from './MaterialUpdateModel.js'

export const materialUpdateRunAt = (now: DateTime.Utc): DateTime.Utc =>
  toWarsawZoned(now).pipe(
    DateTime.setParts({ hour: materialUpdateRunHour, minute: 0, second: 0, millisecond: 0 }),
    DateTime.toUtc,
  )

const byTime = Order.mapInput(DateTime.Order, (event: QuestionEvent<unknown>) => event.at)

const questionChangeOf = (
  events: Arr.NonEmptyReadonlyArray<QuestionEvent<unknown>>,
): Option.Option<QuestionChange> => {
  const isPublishedFirstHere = events.some(event => event.kind === initialPublication)

  if (Arr.lastNonEmpty(Arr.sort(events, byTime)).kind === revisionWithdrawal) {
    return isPublishedFirstHere ? Option.none() : Option.some(withdrawnQuestion)
  }

  if (isPublishedFirstHere) {
    return Option.some(newQuestion)
  }

  return events.some(event => event.kind === substantivePublication)
    ? Option.some(updatedQuestion)
    : Option.none()
}

export const changedQuestions = <Q extends string>(
  events: ReadonlyArray<QuestionEvent<Q>>,
): ReadonlyArray<ChangedQuestion<Q>> =>
  Arr.getSomes(
    Rec.values(Arr.groupBy(events, (event): string => event.questionId)).map(questionEvents =>
      Option.map(questionChangeOf(questionEvents), change => ({
        questionId: questionEvents[0].questionId,
        change,
      })),
    ),
  )

const countOf = (changes: ReadonlyArray<ChangedQuestion<unknown>>, change: QuestionChange) =>
  QuestionCount.make(changes.filter(changed => changed.change === change).length)

export const noticeCounts = (
  changes: MaterialChanges,
  accessScope: ExamAccessScope,
): Option.Option<QuestionChangeCounts> => {
  const visible = [
    ...(includesExamPart(accessScope, writtenExamAccess) ? changes.written : []),
    ...(includesExamPart(accessScope, oralExamAccess) ? changes.oral : []),
  ]

  return visible.length === 0
    ? Option.none()
    : Option.some({
        updatedQuestionCount: countOf(visible, updatedQuestion),
        newQuestionCount: countOf(visible, newQuestion),
        withdrawnQuestionCount: countOf(visible, withdrawnQuestion),
      })
}
