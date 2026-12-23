import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import {
  examAnswerXpReason,
  finishedExamXpReason,
} from '@inzpro/domain/modules/learning-xp/xp-reason'
import { examMode } from '@inzpro/domain/modules/learning/review'
import { DailyAnswerCount } from '@inzpro/domain/modules/streak/streak'
import { Array as Arr, Effect, Option, Order } from 'effect'
import {
  LearningAchievement,
  LearningRewardsService,
  noLearningRewards,
  reachedStreakAchievements,
} from '~backend/modules/learning-xp/public.js'
import { studyDayOf } from '~backend/modules/learning/public.js'
import { requirePathAccess } from '~backend/modules/preparation/public.js'
import { passedMockExamBridgeOf, StreakActivityService } from '~backend/modules/streak/public.js'
import {
  noAssistance,
  writtenAnswerXpKey,
  WrittenEvidenceSource,
  WrittenReviewService,
} from '~backend/modules/written-study/public.js'

import * as ExamRewardPolicy from '../domain/ExamRewardPolicy.js'
import * as ExamScoringPolicy from '../domain/ExamScoringPolicy.js'
import { type FinishedAttempt, MockExamAttempt } from '../domain/MockExamAttempt.js'
import * as MockExamAttemptDecider from '../domain/MockExamAttemptDecider.js'
import { ExamStatisticsRepository } from './ports/ExamStatisticsRepository.js'
import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

const settle = Effect.fnUntraced(function* (attempt: FinishedAttempt) {
  const mockExamAttemptRepository = yield* MockExamAttemptRepository
  const examStatisticsRepository = yield* ExamStatisticsRepository
  const writtenReviewService = yield* WrittenReviewService
  const learningRewardsService = yield* LearningRewardsService
  const streakActivityService = yield* StreakActivityService
  const { userId, pathId, finishedAt } = attempt

  const { goal } = yield* requirePathAccess(userId, pathId, { includeArchived: true })

  const passedFullExamsBefore = yield* mockExamAttemptRepository.countPassedFullExams(
    userId,
    pathId,
  )

  const sheet = yield* mockExamAttemptRepository.freezeAnswerSheet(attempt)
  const result = ExamScoringPolicy.score(attempt, sheet)
  const reward = ExamRewardPolicy.rewardOf({ attempt, sheet, result, passedFullExamsBefore })
  const answers = Arr.sortWith(reward.answers, answer => answer.questionRevisionId, Order.String)

  yield* writtenReviewService.recordWrittenEvidence(
    { userId, qualificationPathId: pathId, goalVersion: attempt.goalVersion },
    answers.map(answer => ({
      questionId: answer.questionId,
      questionRevisionId: answer.questionRevisionId,
      answerId: answer.answerId,
      isCorrect: answer.isCorrect,
      source: WrittenEvidenceSource.MockExamAnswer({
        attemptId: attempt.id,
        position: answer.position,
      }),
      mode: examMode,
      assistance: noAssistance,
      answeredAt: answer.answeredAt,
    })),
  )

  const recipient = { userId, pathId, examSessionId: goal.examSessionId }

  const answerXp = yield* learningRewardsService.awardXpBatch(
    userId,
    answers.map(answer => ({
      pathId,
      examSessionId: goal.examSessionId,
      reason: examAnswerXpReason,
      amount: answer.xp,
      awardKey: writtenAnswerXpKey(answer.questionId, answer.answeredAt),
      awardedAt: answer.answeredAt,
    })),
  )

  const completionXp = yield* Option.match(reward.completion, {
    onNone: () => Effect.succeed(LearningXp.make(0)),
    onSome: ({ amount, dailyLimit }) =>
      learningRewardsService.awardXp(
        {
          ...recipient,
          reason: finishedExamXpReason,
          amount,
          awardKey: `exam-finished:${attempt.id}`,
          awardedAt: finishedAt,
        },
        dailyLimit,
      ),
  })

  if (reward.passedFullExam) {
    yield* streakActivityService.grantStreakBridges(userId, passedMockExamBridgeOf(finishedAt))
  }

  const streaks = yield* Effect.forEach(reward.studyDays, ({ answeredAt, answerCount }) =>
    streakActivityService.recordStreakAnswers(
      userId,
      answeredAt,
      DailyAnswerCount.make(answerCount),
    ),
  )

  const rewards = yield* learningRewardsService.grantLearningRewards(
    { ...recipient, at: finishedAt },
    [
      ...(reward.passedFullExam ? [LearningAchievement.PassedMockExam()] : []),
      ...streaks.flatMap(reachedStreakAchievements),
    ],
    reward.badges,
  )

  yield* mockExamAttemptRepository.finish(attempt, {
    result,
    earnedXp: LearningXp.make(answerXp + completionXp),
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
  events: ReadonlyArray<MockExamAttemptDecider.AttemptEvent>,
) {
  const next = events.reduce(MockExamAttemptDecider.evolve, attempt)

  return events.length > 0 && MockExamAttempt.guards.Finished(next)
    ? yield* settle(next)
    : noLearningRewards
})
