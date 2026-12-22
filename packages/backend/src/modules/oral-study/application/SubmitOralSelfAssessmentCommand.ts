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
import { Transaction } from '~backend/database/Transaction.js'
import { closesPlannedRound } from '~backend/modules/daily-plan/domain/DailyPlanRules.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import { LearningRewardsService } from '~backend/modules/learning-xp/application/AwardXpService.js'
import {
  LearningAchievement,
  noLearningRewards,
} from '~backend/modules/learning-xp/domain/LearningRewardModel.js'
import { reachedStreakAchievements } from '~backend/modules/learning-xp/domain/LearningRewardRules.js'
import { xpStudyDate } from '~backend/modules/learning-xp/domain/LearningXpRules.js'
import {
  QuestionRevisionWithdrawn,
  SessionAlreadyEnded,
  SessionQuestionMissing,
} from '~backend/modules/learning/domain/Errors.js'
import { currentLearningRound } from '~backend/modules/learning/domain/LearningRoundRules.js'
import { OralDailyPlanService } from '~backend/modules/oral-study/application/OralDailyPlanService.js'
import { OralReviewService } from '~backend/modules/oral-study/application/OralReviewStateService.js'
import { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import { OralStudyRepository } from '~backend/modules/oral-study/application/OralStudyRepository.js'
import {
  OralQuestionAlreadyAssessed,
  OralRevisionNotInSession,
} from '~backend/modules/oral-study/domain/Errors.js'
import { oralExamAt } from '~backend/modules/oral-study/domain/OralExamDayRules.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'
import { StreakActivityService } from '~backend/modules/streak/application/StreakActivityService.js'
import { completedRoundBridgeOf } from '~backend/modules/streak/domain/StreakRules.js'

import { oralSelfAssessmentXp } from '../domain/OralXpRules.js'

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
