import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { ExamFeedbackStep } from '@inzpro/domain/modules/submissions/exam-feedback'
import { DateTime, Effect, Option } from 'effect'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'
import type { ExamFeedbackAnswers } from '~api/modules/submissions/domain/exam-feedback.model.js'
import {
  examFeedbackStepAfter,
  isLastExamFeedbackStep,
} from '~api/modules/submissions/domain/exam-feedback.rules.js'

import { examFeedbackLookup, requireCurrentExamSession } from './exam-feedback.service.js'
import { SubmissionsRepository } from './submissions.repository.js'

export const saveExamFeedback = Effect.fn('Submissions.saveExamFeedback')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  examSessionId: ExamSessionId,
  examPart: ExamPart,
  step: ExamFeedbackStep,
  answers: ExamFeedbackAnswers,
) {
  const assignment = yield* requirePathAccess(userId, pathId, { part: examPart })
  yield* requireCurrentExamSession(assignment, examSessionId)
  const submissionsRepository = yield* SubmissionsRepository

  const saved = yield* submissionsRepository.saveExamFeedbackAnswers(
    userId,
    pathId,
    examSessionId,
    examPart,
    answers,
    {
      nextStep: examFeedbackStepAfter(step),
      completedAt: isLastExamFeedbackStep(step) ? Option.some(yield* DateTime.now) : Option.none(),
    },
  )

  const feedbackOf = yield* examFeedbackLookup(assignment)

  return feedbackOf(examPart, Option.some(saved))
})
