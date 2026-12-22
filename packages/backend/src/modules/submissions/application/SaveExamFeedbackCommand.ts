import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  oralExamFeedbackBadge,
  writtenExamFeedbackBadge,
} from '@inzpro/domain/modules/learning-xp/badge'
import { type ExamPart, writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { ExamFeedbackStep } from '@inzpro/domain/modules/submissions/exam-feedback'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import { LearningRewardsService } from '~backend/modules/learning-xp/application/AwardXpService.js'
import { noLearningRewards } from '~backend/modules/learning-xp/domain/LearningRewardModel.js'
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
      const learningRewardsService = yield* LearningRewardsService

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
          ? yield* learningRewardsService.grantLearningRewards(
              { userId, pathId, examSessionId, at: now },
              [],
              [examPart === writtenExamAccess ? writtenExamFeedbackBadge : oralExamFeedbackBadge],
            )
          : noLearningRewards

      return { feedback, rewards }
    }),
  )
})
