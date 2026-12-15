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
import {
  finishedAttempt,
  submittedAttempt,
  type MockExamAttemptId,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DailyAnswerCount } from '@inzpro/domain/modules/streak/streak'
import { Context, Layer, Array as Arr, DateTime, Effect, Option, Order } from 'effect'
import type { UserLockError } from '~api/modules/identity/application/errors.js'
import { UserLockService } from '~api/modules/identity/application/user-lock.service.js'
import { LearningRewardsService } from '~api/modules/learning-xp/application/award-xp.service.js'
import type { XpWriteError, XpReadError } from '~api/modules/learning-xp/application/errors.js'
import {
  LearningAchievement,
  noLearningRewards,
  type LearningRewards,
} from '~api/modules/learning-xp/domain/learning-reward.model.js'
import { reachedStreakAchievements } from '~api/modules/learning-xp/domain/learning-reward.rules.js'
import { examMode } from '~api/modules/learning/domain/review-state.model.js'
import { studyDayOf } from '~api/modules/learning/domain/study-day.rules.js'
import type { NotificationsWriteError } from '~api/modules/notifications/application/errors.js'
import type { PreparationReadError } from '~api/modules/preparation/application/errors.js'
import { checkPathAccess } from '~api/modules/preparation/application/path-access.policy.js'
import { PreparationReader } from '~api/modules/preparation/application/preparation.reader.js'
import type { PathPermissionDenied } from '~api/modules/preparation/domain/errors.js'
import type { StreakReadError, StreakWriteError } from '~api/modules/streak/application/errors.js'
import { StreakActivityService } from '~api/modules/streak/application/streak-activity.service.js'
import { passedMockExamBridgeOf } from '~api/modules/streak/domain/streak.rules.js'
import type {
  StudyWriteError,
  StudyReadError,
} from '~api/modules/written-study/application/errors.js'
import { WrittenReviewService } from '~api/modules/written-study/application/review-state.service.js'
import {
  noAssistance,
  WrittenEvidenceSource,
} from '~api/modules/written-study/domain/review-state.model.js'

import type { AttemptClock } from '../domain/mock-exam-attempt.model.js'
import { attemptScoreCounts, scoreAttempt } from '../domain/mock-exam-attempt.rules.js'
import { attemptEnding, isDueToExpire } from '../domain/mock-exam-clock.rules.js'
import {
  finalExamAnswerXp,
  finishedExamXp,
  finishedExamDailyLimit,
} from '../domain/mock-exam-xp.rules.js'
import type { MockExamWriteError, MockExamReadError } from './errors.js'
import { MockExamReader } from './mock-exam.reader.js'
import { MockExamRepository } from './mock-exam.repository.js'

type AttemptEndingError =
  | MockExamWriteError
  | StudyWriteError
  | NotificationsWriteError
  | XpWriteError
  | XpReadError
  | StreakReadError
  | StreakWriteError
  | StudyReadError
  | PathPermissionDenied
  | PreparationReadError
  | MockExamReadError

export class AttemptEndingService extends Context.Service<
  AttemptEndingService,
  {
    readonly lockAttemptForEnding: (
      userId: UserId,
      pathId: QualificationPathId,
      attemptId: MockExamAttemptId,
    ) => Effect.Effect<Option.Option<AttemptClock>, MockExamWriteError | UserLockError>
    readonly endLockedAttempt: (
      userId: UserId,
      pathId: QualificationPathId,
      attemptId: MockExamAttemptId,
      clock: AttemptClock,
      now: DateTime.Utc,
    ) => Effect.Effect<LearningRewards, AttemptEndingError>
    readonly finishIfExpired: (
      userId: UserId,
      pathId: QualificationPathId,
      attemptId: MockExamAttemptId,
    ) => Effect.Effect<void, AttemptEndingError | UserLockError>
  }
>()('api/modules/mock-exams/AttemptEndingService') {
  static readonly layer = Layer.effect(
    AttemptEndingService,
    Effect.gen(function* () {
      const learningRewardsService = yield* LearningRewardsService
      const writtenReviewService = yield* WrittenReviewService
      const streakActivityService = yield* StreakActivityService
      const mockExamRepository = yield* MockExamRepository
      const userLockService = yield* UserLockService
      const mockExamReader = yield* MockExamReader
      const preparationReader = yield* PreparationReader

      const lockAttemptForEnding = Effect.fn('AttemptEndingService.lockAttemptForEnding')(
        function* (userId: UserId, pathId: QualificationPathId, attemptId: MockExamAttemptId) {
          yield* userLockService.lockUser(userId)

          return yield* mockExamRepository.lockAttempt(userId, pathId, attemptId)
        },
      )

      const endLockedAttempt = Effect.fn('AttemptEndingService.endLockedAttempt')(function* (
        userId: UserId,
        pathId: QualificationPathId,
        attemptId: MockExamAttemptId,
        clock: AttemptClock,
        now: DateTime.Utc,
      ) {
        const score = yield* mockExamReader.scoreAttempt(userId, pathId, attemptId)

        if (Option.isNone(score)) {
          return noLearningRewards
        }

        const ending = attemptEnding(clock, now)

        const result = scoreAttempt(attemptScoreCounts(score.value), ending)

        const { goal } = yield* checkPathAccess(preparationReader, userId, pathId, {
          includeArchived: true,
        })

        let earnedXp = LearningXp.make(0)

        const finalAnswers = yield* mockExamReader.finalAnswers(attemptId)

        const answersInSharedStatisticsLockOrder = Arr.sortWith(
          finalAnswers,
          answer => answer.questionRevisionId,
          Order.String,
        )

        for (const answer of answersInSharedStatisticsLockOrder) {
          const awarded = yield* learningRewardsService.awardXp({
            userId,
            pathId,
            examSessionId: goal.examSessionId,
            reason: examAnswerXpReason,
            amount: finalExamAnswerXp(answer.isCorrect),
            awardKey: `exam:${attemptId}:${answer.questionId}`,
            awardedAt: ending.finishedAt,
          })

          earnedXp = LearningXp.make(earnedXp + awarded)
          yield* writtenReviewService.recordWrittenEvidence(
            {
              userId,
              qualificationPathId: pathId,
              goalVersion: answer.goalVersion,
              questionId: answer.questionId,
              questionRevisionId: answer.questionRevisionId,
              answerId: answer.answerId,
              isCorrect: answer.isCorrect,
              source: WrittenEvidenceSource.MockExamAnswer({
                attemptId,
                position: answer.position,
              }),
            },
            { mode: examMode, assistance: noAssistance, answeredAt: ending.finishedAt },
          )
        }

        const passed = Option.getOrElse(result.passed, () => false)
        const isFullExam = !score.value.isRetry

        if (isFullExam) {
          const awarded = yield* learningRewardsService.awardXp(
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

          yield* streakActivityService.grantStreakBridges(
            userId,
            passedMockExamBridgeOf(ending.finishedAt),
          )
        }

        const streak = yield* streakActivityService.recordStreakAnswers(
          userId,
          ending.finishedAt,
          DailyAnswerCount.make(finalAnswers.length),
        )

        return yield* learningRewardsService.grantLearningRewards(
          { userId, pathId, examSessionId: goal.examSessionId, at: ending.finishedAt },
          [
            ...(passedFullExam ? [LearningAchievement.PassedMockExam()] : []),
            ...reachedStreakAchievements(streak),
          ],
          badges,
        )
      })

      const finishIfExpired = Effect.fn('AttemptEndingService.finishIfExpired')(function* (
        userId: UserId,
        pathId: QualificationPathId,
        attemptId: MockExamAttemptId,
      ) {
        const clock = yield* lockAttemptForEnding(userId, pathId, attemptId)
        const now = yield* DateTime.now

        if (Option.isSome(clock) && isDueToExpire(clock.value, now)) {
          yield* endLockedAttempt(userId, pathId, attemptId, clock.value, now)
        }
      })

      return AttemptEndingService.of({ lockAttemptForEnding, endLockedAttempt, finishIfExpired })
    }),
  )
}
