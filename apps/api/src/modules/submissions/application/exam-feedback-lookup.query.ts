import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { resultExamFeedbackStep } from '@inzpro/domain/modules/submissions/exam-feedback'
import { DateTime, Effect, Option } from 'effect'
import type { UserQualificationPath } from '~api/modules/preparation/domain/preparation.model.js'
import { ExamFeedbackSessionNotCurrent } from '~api/modules/submissions/domain/errors.js'
import {
  type ExamFeedback,
  type ExamFeedbackRecord,
  unansweredExamFeedback,
} from '~api/modules/submissions/domain/exam-feedback.model.js'
import { examPartsAfterExam } from '~api/modules/submissions/domain/exam-feedback.rules.js'

export const examFeedbackLookup = Effect.fn('Submissions.examFeedbackLookup')(function* (
  assignment: UserQualificationPath,
) {
  const { goal } = assignment

  const afterExam = examPartsAfterExam(
    assignment.accessScope,
    {
      writtenAt: goal.writtenAt,
      oralExamDate: goal.oralExamDate,
      oralPlanningAt: goal.oralPlanningAt,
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

export const requireCurrentExamSession = Effect.fn('Submissions.requireCurrentExamSession')(
  function* (assignment: UserQualificationPath, examSessionId: ExamSessionId) {
    if (assignment.goal.examSessionId !== examSessionId) {
      return yield* new ExamFeedbackSessionNotCurrent()
    }
  },
)
