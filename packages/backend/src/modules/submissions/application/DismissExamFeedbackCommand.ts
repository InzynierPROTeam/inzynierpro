import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

import { examFeedbackLookup, requireCurrentExamSession } from './ExamFeedbackLookupQuery.js'
import { SubmissionsRepository } from './SubmissionsRepository.js'

export const dismissExamFeedback = Effect.fn('Submissions.dismissExamFeedback')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  examSessionId: ExamSessionId,
  examPart: ExamPart,
) {
  const assignment = yield* requirePathAccess(userId, pathId, { part: examPart })
  yield* requireCurrentExamSession(assignment, examSessionId)
  const submissionsRepository = yield* SubmissionsRepository

  const dismissed = yield* submissionsRepository.dismissExamFeedback(
    userId,
    pathId,
    examSessionId,
    examPart,
    yield* DateTime.now,
  )

  const feedbackOf = yield* examFeedbackLookup(assignment)

  return feedbackOf(examPart, Option.some(dismissed))
})
