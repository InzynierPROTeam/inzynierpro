import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { type BadgeCode, firstDailyPlanBadge } from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { oralSelfAssessmentXpReason } from '@inzpro/domain/modules/learning-xp/xp-reason'
import type { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { regularStudySession } from '@inzpro/domain/modules/learning/study-session'
import type {
  OralSelfAssessment,
  OralStudySessionId,
} from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DailyAnswerCount } from '@inzpro/domain/modules/streak/streak'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { closesPlannedRound } from '~api/modules/daily-plan/domain/daily-plan.rules.js'
import { UserLockService } from '~api/modules/identity/application/user-lock.service.js'
import { LearningRewardsService } from '~api/modules/learning-xp/application/award-xp.service.js'
import {
  LearningAchievement,
  noLearningRewards,
} from '~api/modules/learning-xp/domain/learning-reward.model.js'
import { reachedStreakAchievements } from '~api/modules/learning-xp/domain/learning-reward.rules.js'
import { xpStudyDate } from '~api/modules/learning-xp/domain/learning-xp.rules.js'
import {
  QuestionRevisionWithdrawn,
  SessionAlreadyEnded,
  SessionQuestionMissing,
} from '~api/modules/learning/domain/errors.js'
import { currentLearningRound } from '~api/modules/learning/domain/learning-round.rules.js'
import { OralDailyPlanService } from '~api/modules/oral-study/application/oral-daily-plan.service.js'
import { OralReviewService } from '~api/modules/oral-study/application/oral-review-state.service.js'
import { OralStudyReader } from '~api/modules/oral-study/application/oral-study.reader.js'
import { OralStudyRepository } from '~api/modules/oral-study/application/oral-study.repository.js'
import {
  OralQuestionAlreadyAssessed,
  OralRevisionNotInSession,
} from '~api/modules/oral-study/domain/errors.js'
import { oralExamAt } from '~api/modules/oral-study/domain/oral-exam-day.rules.js'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'
import { StreakActivityService } from '~api/modules/streak/application/streak-activity.service.js'
import { completedRoundBridgeOf } from '~api/modules/streak/domain/streak.rules.js'

import { oralSelfAssessmentXp } from '../domain/oral-xp.rules.js'

const syncOralLearningRound = Effect.fn('Study.syncOralLearningRound')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  const oralStudyReader = yield* OralStudyReader
  const oralStudyRepository = yield* OralStudyRepository
  const progress = yield* oralStudyReader.learningRound(userId, pathId)
  const round = currentLearningRound(progress)

  if (round !== progress.round) {
    yield* oralStudyRepository.storeLearningRound(userId, pathId, round)
  }

  return round
})

export const submitOralSelfAssessment = Effect.fn('Study.submitOralSelfAssessment')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  sessionId: OralStudySessionId,
  position: SessionQuestionPosition,
  oralRevisionId: OralRevisionId,
  selfAssessment: OralSelfAssessment,
) {
  const oralStudyReader = yield* OralStudyReader
  const oralStudyRepository = yield* OralStudyRepository
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      const learningRewardsService = yield* LearningRewardsService
      const oralReviewService = yield* OralReviewService
      const oralDailyPlanService = yield* OralDailyPlanService
      const streakActivityService = yield* StreakActivityService

      yield* userLockService.lockUser(userId)

      const { goal, districtChamber } = yield* requirePathAccess(userId, pathId, {
        part: oralExamAccess,
      })

      const found = Option.all({
        session: yield* oralStudyReader.session(userId, pathId, sessionId),
        question: yield* oralStudyReader.sessionQuestion(
          userId,
          pathId,
          sessionId,
          position,
          Option.map(districtChamber, ({ id }) => id),
        ),
      })

      if (Option.isNone(found)) {
        return yield* new SessionQuestionMissing()
      }

      const { session, question } = found.value

      if (Option.isSome(question.selfAssessment)) {
        if (question.selfAssessment.value.value === selfAssessment) {
          return { question, session, awardedXp: LearningXp.make(0), rewards: noLearningRewards }
        }

        return yield* new OralQuestionAlreadyAssessed()
      }

      if (Option.isSome(session.endedAt)) {
        return yield* new SessionAlreadyEnded()
      }

      if (question.oralRevisionId !== oralRevisionId) {
        return yield* new OralRevisionNotInSession()
      }

      if (question.isWithdrawn) {
        return yield* new QuestionRevisionWithdrawn()
      }

      const answeredAt = yield* DateTime.now

      const earnedXp = yield* learningRewardsService.awardXp({
        userId,
        pathId,
        examSessionId: goal.examSessionId,
        reason: oralSelfAssessmentXpReason,
        amount: oralSelfAssessmentXp,
        awardKey: `oral:${question.questionId}:${xpStudyDate(answeredAt)}`,
        awardedAt: answeredAt,
      })

      const stored = yield* oralStudyRepository.recordSelfAssessment(
        sessionId,
        position,
        oralRevisionId,
        selfAssessment,
        earnedXp,
      )

      yield* oralReviewService.recordOralEvidence({
        userId,
        qualificationPathId: pathId,
        goalVersion: session.goalVersion,
        questionId: question.questionId,
        oralRevisionId,
        sessionId,
        position,
        selfAssessment,
        mode: session.kind,
        answeredAt,
      })

      const achievements: Array<LearningAchievement> = []
      const badges: Array<BadgeCode> = []

      if (session.kind === regularStudySession) {
        const round = yield* syncOralLearningRound(userId, pathId)
        const before = yield* oralStudyReader.learningRound(userId, pathId)
        yield* oralDailyPlanService.prepareOralDailyPlan(
          userId,
          pathId,
          oralExamAt(goal),
          before,
          answeredAt,
        )
        yield* oralStudyRepository.recordCoverage(
          userId,
          pathId,
          question.questionId,
          oralRevisionId,
          round,
        )
        const after = yield* oralStudyReader.learningRound(userId, pathId)

        if (
          yield* oralDailyPlanService.recordOralDailyPlanAnswer(userId, pathId, answeredAt, {
            before,
            after,
          })
        ) {
          badges.push(firstDailyPlanBadge)
        }

        if (closesPlannedRound({ before, after })) {
          yield* streakActivityService.grantStreakBridges(
            userId,
            completedRoundBridgeOf(pathId, oralExamAccess, after.round, answeredAt),
          )
          achievements.push(
            LearningAchievement.CompletedRound({ part: oralExamAccess, round: after.round }),
          )
        }

        yield* syncOralLearningRound(userId, pathId)
      }

      const streak = yield* streakActivityService.recordStreakAnswers(
        userId,
        answeredAt,
        DailyAnswerCount.make(1),
      )

      const rewards = yield* learningRewardsService.grantLearningRewards(
        { userId, pathId, examSessionId: goal.examSessionId, at: answeredAt },
        [...achievements, ...reachedStreakAchievements(streak)],
        badges,
      )

      const next = yield* oralStudyReader.nextOpenPosition(sessionId, position)

      const moved = yield* oralStudyRepository.moveSession(
        sessionId,
        Option.getOrElse(next, () => position),
      )

      return {
        question: { ...question, selfAssessment: Option.some(stored) },
        session: moved,
        awardedXp: earnedXp,
        rewards,
      }
    }),
  )
})
