import { DateTime, Effect, Option } from 'effect'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import * as ExamFeedbackPolicy from '../domain/ExamFeedbackPolicy.js'
import { type ExamFeedbackKey, ExamFeedbackRepository } from './ports/ExamFeedbackRepository.js'

export const execute = Effect.fn('Submissions.DismissExamFeedbackCommand.execute')(function* (
  key: ExamFeedbackKey,
) {
  const examFeedbackRepository = yield* ExamFeedbackRepository
  const preparationAccess = yield* PreparationAccess

  const assignment = yield* preparationAccess.require(key.userId, key.pathId, {
    part: key.examPart,
  })

  yield* ExamFeedbackPolicy.requireCurrentExamSession(assignment, key.examSessionId)

  const now = yield* DateTime.now
  const dismissed = yield* examFeedbackRepository.dismiss(key, now)

  return ExamFeedbackPolicy.examFeedbackOf(assignment, key.examPart, Option.some(dismissed), now)
})
