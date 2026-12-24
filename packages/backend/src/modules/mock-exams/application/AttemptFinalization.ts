import { Array as Arr, Effect, Option, Order } from 'effect'
import { AnswerFact, LearningRewards, noRewards } from '~backend/modules/gamification/public.js'
import { studyDayOf } from '~backend/modules/learning/public.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'
import { WrittenEvidence } from '~backend/modules/written-study/public.js'

import * as ExamRewardPolicy from '../domain/ExamRewardPolicy.js'
import * as ExamScoringPolicy from '../domain/ExamScoringPolicy.js'
import { type FinishedAttempt, MockExamAttempt } from '../domain/MockExamAttempt.js'
import * as MockExamAttemptDecider from '../domain/MockExamAttemptDecider.js'
import type { AttemptEvent } from '../domain/MockExamAttemptEvent.js'
import { ExamStatisticsRepository } from './ports/ExamStatisticsRepository.js'
import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

const settle = Effect.fnUntraced(function* (attempt: FinishedAttempt) {
  const mockExamAttemptRepository = yield* MockExamAttemptRepository
  const examStatisticsRepository = yield* ExamStatisticsRepository
  const writtenEvidence = yield* WrittenEvidence
  const learningRewards = yield* LearningRewards
  const preparationAccessService = yield* PreparationAccessService
  const { userId, pathId, finishedAt } = attempt

  const { goal } = yield* preparationAccessService.require(userId, pathId, {
    includeArchived: true,
  })

  const passedFullExamsBefore = yield* mockExamAttemptRepository.countPassedFullExams(
    userId,
    pathId,
  )

  const sheet = yield* mockExamAttemptRepository.freezeAnswerSheet(attempt)
  const result = ExamScoringPolicy.score(attempt, sheet)
  const reward = ExamRewardPolicy.rewardOf({ attempt, sheet, result, passedFullExamsBefore })
  const answers = Arr.sortWith(reward.answers, answer => answer.questionRevisionId, Order.String)

  yield* writtenEvidence.recordExamAnswers({
    userId,
    pathId,
    goalVersion: attempt.goalVersion,
    attemptId: attempt.id,
    answers: answers.map(answer => ({
      position: answer.position,
      questionId: answer.questionId,
      questionRevisionId: answer.questionRevisionId,
      answerId: answer.answerId,
      isCorrect: answer.isCorrect,
      answeredAt: answer.answeredAt,
    })),
  })

  const { earnedXp, rewards } = yield* learningRewards.record({
    userId,
    pathId,
    examSessionId: goal.examSessionId,
    occurredAt: finishedAt,
    answers: answers.map(answer =>
      AnswerFact.ExamAnswer({
        questionId: answer.questionId,
        isCorrect: answer.isAnsweredCorrectly,
        answeredAt: answer.answeredAt,
      }),
    ),
    completedRounds: [],
    finishedExam: reward.finishedExam,
    achievements: reward.achievements,
  })

  yield* mockExamAttemptRepository.finish(attempt, {
    result,
    earnedXp,
    badges: rewards.badges,
  })

  if (Option.isNone(attempt.retryOf)) {
    yield* examStatisticsRepository.recordFinishedExam({
      blueprintId: attempt.blueprintId,
      blueprintVersion: attempt.blueprintVersion,
      studyDay: studyDayOf(finishedAt).start,
      percent: result.percent,
      isPassed: Option.getOrElse(result.passed, () => false),
      activeSeconds: result.activeSeconds,
    })
  }

  return rewards
})

export const finishAttempt = Effect.fn('AttemptFinalization.finishAttempt')(function* (
  attempt: MockExamAttempt,
  events: ReadonlyArray<AttemptEvent>,
) {
  const next = events.reduce(MockExamAttemptDecider.evolve, attempt)

  return events.length > 0 && MockExamAttempt.guards.Finished(next)
    ? yield* settle(next)
    : noRewards
})
