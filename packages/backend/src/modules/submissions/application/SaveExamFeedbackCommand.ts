import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { ExamFeedbackStep } from '@inzpro/domain/modules/submissions/exam-feedback'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import {
  LearningAchievement,
  LearningRewards,
  noRewards,
} from '~backend/modules/gamification/public.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'
import type { ExamFeedbackAnswers } from '~backend/modules/submissions/domain/ExamFeedbackModel.js'
import {
  examFeedbackStepAfter,
  isLastExamFeedbackStep,
} from '~backend/modules/submissions/domain/ExamFeedbackRules.js'

import { examFeedbackLookup, requireCurrentExamSession } from './ExamFeedbackLookupQuery.js'
import { SubmissionsRepository } from './SubmissionsRepository.js'

export const saveExamFeedback = Effect.fn('Submissions.saveExamFeedback')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  examSessionId: ExamSessionId,
  examPart: ExamPart,
  step: ExamFeedbackStep,
  answers: ExamFeedbackAnswers,
) {
  const transaction = yield* Transaction
  const submissionsRepository = yield* SubmissionsRepository
  const userLockService = yield* UserLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      const learningRewards = yield* LearningRewards

      yield* userLockService.lockUser(userId)
      const assignment = yield* requirePathAccess(userId, pathId, { part: examPart })
      yield* requireCurrentExamSession(assignment, examSessionId)

      const now = yield* DateTime.now
      const isLastStep = isLastExamFeedbackStep(step)

      const saved = yield* submissionsRepository.saveExamFeedbackAnswers(
        userId,
        pathId,
        examSessionId,
        examPart,
        answers,
        {
          nextStep: examFeedbackStepAfter(step),
          completedAt: isLastStep ? Option.some(now) : Option.none(),
        },
      )

      const feedbackOf = yield* examFeedbackLookup(assignment)
      const feedback = feedbackOf(examPart, Option.some(saved))

      const rewards =
        isLastStep && feedback.isAfterExam
          ? (yield* learningRewards.record({
              userId,
              pathId,
              examSessionId,
              occurredAt: now,
              answers: [],
              completedRounds: [],
              finishedExam: Option.none(),
              achievements: [LearningAchievement.GaveExamFeedback({ part: examPart })],
            })).rewards
          : noRewards

      return { feedback, rewards }
    }),
  )
})
