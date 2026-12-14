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
import { Transaction } from '~api/lib/transaction.js'
import { UserLockService } from '~api/modules/identity/application/user-lock.service.js'
import { LearningRewardsService } from '~api/modules/learning-xp/application/award-xp.service.js'
import { noLearningRewards } from '~api/modules/learning-xp/domain/learning-reward.model.js'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'
import type { ExamFeedbackAnswers } from '~api/modules/submissions/domain/exam-feedback.model.js'
import {
  examFeedbackStepAfter,
  isLastExamFeedbackStep,
} from '~api/modules/submissions/domain/exam-feedback.rules.js'

import { examFeedbackLookup, requireCurrentExamSession } from './exam-feedback-lookup.query.js'
import { SubmissionsRepository } from './submissions.repository.js'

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
