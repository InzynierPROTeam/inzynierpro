import type { ExamFeedbackStep } from '@inzpro/domain/modules/submissions/exam-feedback'
import { DateTime, Effect, Option } from 'effect'
import {
  LearningAchievement,
  LearningRewards,
  noRewards,
} from '~backend/modules/gamification/public.js'
import { UserLocks } from '~backend/modules/identity/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { ExamFeedbackAnswers } from '../domain/ExamFeedback.js'
import * as ExamFeedbackPolicy from '../domain/ExamFeedbackPolicy.js'
import { type ExamFeedbackKey, ExamFeedbackRepository } from './ports/ExamFeedbackRepository.js'

type Input = ExamFeedbackKey & {
  readonly step: ExamFeedbackStep
  readonly answers: ExamFeedbackAnswers
}

export const execute = Effect.fn('Submissions.SaveExamFeedbackCommand.execute')(function* ({
  step,
  answers,
  ...key
}: Input) {
  const transaction = yield* Transaction
  const examFeedbackRepository = yield* ExamFeedbackRepository
  const userLocks = yield* UserLocks
  const preparationAccess = yield* PreparationAccess
  const learningRewards = yield* LearningRewards

  const { userId, pathId, examSessionId, examPart } = key

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLocks.lockUser(userId)

      const assignment = yield* preparationAccess.require(userId, pathId, { part: examPart })

      yield* ExamFeedbackPolicy.requireCurrentExamSession(assignment, examSessionId)

      const now = yield* DateTime.now
      const isLastStep = ExamFeedbackPolicy.isLastExamFeedbackStep(step)

      const saved = yield* examFeedbackRepository.save(key, answers, {
        nextStep: ExamFeedbackPolicy.examFeedbackStepAfter(step),
        completedAt: isLastStep ? Option.some(now) : Option.none(),
      })

      const feedback = ExamFeedbackPolicy.examFeedbackOf(
        assignment,
        examPart,
        Option.some(saved),
        now,
      )

      if (!isLastStep || !feedback.isAfterExam) {
        return { feedback, rewards: noRewards }
      }

      const { rewards } = yield* learningRewards.record({
        userId,
        pathId,
        examSessionId,
        occurredAt: now,
        answers: [],
        completedRounds: [],
        finishedExam: Option.none(),
        achievements: [LearningAchievement.GaveExamFeedback({ part: examPart })],
      })

      return { feedback, rewards }
    }),
  )
})
