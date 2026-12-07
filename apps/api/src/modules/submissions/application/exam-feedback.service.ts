import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import {
  type ExamPart,
  includesExamPart,
  oralExamAccess,
} from '@inzpro/domain/modules/preparation/exam-access'
import { resultExamFeedbackStep } from '@inzpro/domain/modules/submissions/exam-feedback'
import { DateTime, Effect, Option } from 'effect'
import type { UserQualificationPath } from '~api/modules/preparation/domain/preparation.model.js'
import { ProcessScheduleReader } from '~api/modules/qualification-process/application/process-schedule.reader.js'
import { publishedOralExamWindow } from '~api/modules/qualification-process/domain/process-guide.rules.js'
import { ExamFeedbackSessionNotCurrent } from '~api/modules/submissions/domain/errors.js'
import {
  type ExamFeedback,
  type ExamFeedbackRecord,
  unansweredExamFeedback,
} from '~api/modules/submissions/domain/exam-feedback.model.js'
import { examPartsAfterExam } from '~api/modules/submissions/domain/exam-feedback.rules.js'

const oralWindowLastDay = Effect.fn('Submissions.oralWindowLastDay')(function* (
  assignment: UserQualificationPath,
) {
  if (
    !includesExamPart(assignment.accessScope, oralExamAccess) ||
    Option.isSome(assignment.goal.oralExamDate)
  ) {
    return Option.none<DateTime.Utc>()
  }

  const processScheduleReader = yield* ProcessScheduleReader
  const districtChamberId = Option.map(assignment.districtChamber, chamber => chamber.id)

  const schedule = yield* processScheduleReader.schedule(
    assignment.generalChamberId,
    assignment.goal.examSessionId,
    districtChamberId,
  )

  return Option.map(publishedOralExamWindow(schedule, districtChamberId), window =>
    Option.getOrElse(window.endsAt, () => window.startsAt),
  )
})

export const examFeedbackLookup = Effect.fn('Submissions.examFeedbackLookup')(function* (
  assignment: UserQualificationPath,
) {
  const { goal } = assignment

  const afterExam = examPartsAfterExam(
    assignment.accessScope,
    {
      writtenAt: goal.writtenAt,
      oralExamDate: goal.oralExamDate,
      oralWindowLastDay: yield* oralWindowLastDay(assignment),
    },
    yield* DateTime.now,
  )

  return (examPart: ExamPart, record: Option.Option<ExamFeedbackRecord>): ExamFeedback => ({
    examPart,
    examSession: { id: goal.examSessionId, name: goal.sessionName },
    isAfterExam: afterExam.includes(examPart),
    isDismissed: Option.exists(record, found => found.isDismissed),
    isCompleted: Option.exists(record, found => found.isCompleted),
    nextStep: Option.match(record, {
      onNone: () => resultExamFeedbackStep,
      onSome: found => found.nextStep,
    }),
    answers: Option.match(record, {
      onNone: () => unansweredExamFeedback,
      onSome: found => found.answers,
    }),
  })
})

export const requireCurrentExamSession = (
  assignment: UserQualificationPath,
  examSessionId: ExamSessionId,
) =>
  assignment.goal.examSessionId === examSessionId
    ? Effect.void
    : Effect.fail(new ExamFeedbackSessionNotCurrent())
