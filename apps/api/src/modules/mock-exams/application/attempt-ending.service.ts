import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type BadgeCode,
  fivePassedMockExamsBadge,
  perfectMockExamBadge,
  unpausedMockExamPassBadge,
} from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import {
  examAnswerXpReason,
  finishedExamXpReason,
} from '@inzpro/domain/modules/learning-xp/xp-reason'
import { finishedAttempt } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { submittedAttempt } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import type { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DailyAnswerCount } from '@inzpro/domain/modules/streak/streak'
import { Array as Arr, type DateTime, Effect, Option, Order } from 'effect'
import {
  awardXp,
  grantLearningRewards,
} from '~api/modules/learning-xp/application/award-xp.service.js'
import {
  LearningAchievement,
  noLearningRewards,
} from '~api/modules/learning-xp/domain/learning-reward.model.js'
import { reachedStreakAchievements } from '~api/modules/learning-xp/domain/learning-reward.rules.js'
import { examMode } from '~api/modules/learning/domain/review-state.model.js'
import { studyDayOf } from '~api/modules/learning/domain/study-day.rules.js'
import { MockExamReader } from '~api/modules/mock-exams/application/mock-exam.reader.js'
import { MockExamRepository } from '~api/modules/mock-exams/application/mock-exam.repository.js'
import type { AttemptClock } from '~api/modules/mock-exams/domain/mock-exam-attempt.model.js'
import {
  attemptScoreCounts,
  scoreAttempt,
} from '~api/modules/mock-exams/domain/mock-exam-attempt.rules.js'
import { attemptEnding } from '~api/modules/mock-exams/domain/mock-exam-clock.rules.js'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'
import { PreparationRepository } from '~api/modules/preparation/application/preparation.repository.js'
import {
  grantStreakBridges,
  recordStreakAnswers,
} from '~api/modules/streak/application/streak-activity.service.js'
import { passedMockExamBridgeOf } from '~api/modules/streak/domain/streak.rules.js'
import { recordWrittenEvidence } from '~api/modules/written-study/application/review-state.service.js'
import {
  noAssistance,
  WrittenEvidenceSource,
} from '~api/modules/written-study/domain/review-state.model.js'

import {
  finalExamAnswerXp,
  finishedExamXp,
  finishedExamDailyLimit,
} from '../domain/mock-exam-xp.rules.js'

export const lockAttemptForEnding = Effect.fn('MockExams.lockAttemptForEnding')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  attemptId: MockExamAttemptId,
) {
  const preparationRepository = yield* PreparationRepository
  const mockExamRepository = yield* MockExamRepository

  yield* preparationRepository.lockUser(userId)

  return yield* mockExamRepository.lockAttempt(userId, pathId, attemptId)
})

export const endLockedAttempt = Effect.fn('MockExams.endLockedAttempt')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  attemptId: MockExamAttemptId,
  clock: AttemptClock,
  now: DateTime.Utc,
) {
  const mockExamReader = yield* MockExamReader
  const mockExamRepository = yield* MockExamRepository
  const score = yield* mockExamReader.scoreAttempt(userId, pathId, attemptId)

  if (Option.isNone(score)) {
    return noLearningRewards
  }

  const ending = attemptEnding(clock, now)

  const result = scoreAttempt(attemptScoreCounts(score.value), ending)

  const { goal } = yield* requirePathAccess(userId, pathId, { includeArchived: true })
  let earnedXp = LearningXp.make(0)

  const finalAnswers = yield* mockExamReader.finalAnswers(attemptId)

  const answersInSharedStatisticsLockOrder = Arr.sortWith(
    finalAnswers,
    answer => answer.questionRevisionId,
    Order.String,
  )

  for (const answer of answersInSharedStatisticsLockOrder) {
    const awarded = yield* awardXp({
      userId,
      pathId,
      examSessionId: goal.examSessionId,
      reason: examAnswerXpReason,
      amount: finalExamAnswerXp(answer.isCorrect),
      awardKey: `exam:${attemptId}:${answer.questionId}`,
      awardedAt: ending.finishedAt,
    })

    earnedXp = LearningXp.make(earnedXp + awarded)
    yield* recordWrittenEvidence(
      {
        userId,
        qualificationPathId: pathId,
        goalVersion: answer.goalVersion,
        questionId: answer.questionId,
        questionRevisionId: answer.questionRevisionId,
        answerId: answer.answerId,
        isCorrect: answer.isCorrect,
        source: WrittenEvidenceSource.MockExamAnswer({ attemptId, position: answer.position }),
      },
      { mode: examMode, assistance: noAssistance, answeredAt: ending.finishedAt },
    )
  }

  const passed = Option.getOrElse(result.passed, () => false)
  const isFullExam = !score.value.isRetry

  if (isFullExam) {
    const awarded = yield* awardXp(
      {
        userId,
        pathId,
        examSessionId: goal.examSessionId,
        reason: finishedExamXpReason,
        amount: finishedExamXp(passed),
        awardKey: `exam-finished:${attemptId}`,
        awardedAt: ending.finishedAt,
      },
      finishedExamDailyLimit,
    )

    earnedXp = LearningXp.make(earnedXp + awarded)
  }

  yield* mockExamRepository.scoreWithdrawnQuestions(attemptId)
  yield* mockExamRepository.endOpenPause(attemptId, ending.finishedAt)
  yield* mockExamRepository.finishAttempt(
    attemptId,
    { ...ending, status: finishedAttempt },
    result,
    earnedXp,
  )

  if (isFullExam) {
    yield* mockExamRepository.recordFinishedAttemptStatistic({
      attemptId,
      studyDay: studyDayOf(ending.finishedAt).start,
      percent: result.percent,
      isPassed: passed,
      activeSeconds: result.activeSeconds,
    })
  }

  const passedFullExam = isFullExam && passed

  const badges: Array<BadgeCode> = []

  if (passedFullExam) {
    if (result.incorrect === 0 && result.scored > 0) {
      badges.push(perfectMockExamBadge)
    }

    if (result.pauseCount === 0 && ending.endReason === submittedAttempt) {
      badges.push(unpausedMockExamPassBadge)
    }

    if (yield* mockExamReader.hasFivePassedAttempts(userId, pathId)) {
      badges.push(fivePassedMockExamsBadge)
    }

    yield* grantStreakBridges(userId, passedMockExamBridgeOf(ending.finishedAt))
  }

  const streak = yield* recordStreakAnswers(
    userId,
    ending.finishedAt,
    DailyAnswerCount.make(finalAnswers.length),
  )

  return yield* grantLearningRewards(
    { userId, pathId, examSessionId: goal.examSessionId, at: ending.finishedAt },
    [
      ...(passedFullExam ? [LearningAchievement.PassedMockExam()] : []),
      ...reachedStreakAchievements(streak),
    ],
    badges,
  )
})
