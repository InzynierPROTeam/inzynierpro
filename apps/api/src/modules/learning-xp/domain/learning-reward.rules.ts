import {
  type BadgeCode,
  badgeRewards,
  firstOralRoundBadge,
  firstOralSessionBadge,
  firstPassedMockExamBadge,
  firstOralReviewSessionBadge,
  firstWrittenReviewSessionBadge,
  firstWrittenRoundBadge,
  firstWrittenSessionBadge,
  streakBadgeThresholds,
  totalXpBadgeThresholds,
} from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { badgeXpReason, completedRoundXpReason } from '@inzpro/domain/modules/learning-xp/xp-reason'
import {
  regularStudySession,
  reviewStudySession,
} from '@inzpro/domain/modules/learning/study-session'
import { type ExamPart, writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { StreakLength } from '@inzpro/domain/modules/streak/streak'
import { Option, Record } from 'effect'
import type { LearningRoundNumber } from '~api/modules/learning/domain/learning-round.model.js'

import { LearningAchievement, type RewardTrigger } from './learning-reward.model.js'
import type { BadgeXpAward, XpAward } from './learning-xp.model.js'

const completedRoundXp = LearningXp.make(1000)

export const achievementBadges = (achievement: LearningAchievement) =>
  LearningAchievement.$match(achievement, {
    CompletedRound: ({ part }): ReadonlyArray<BadgeCode> => [
      part === writtenExamAccess ? firstWrittenRoundBadge : firstOralRoundBadge,
    ],
    StreakReached: ({ length }): ReadonlyArray<BadgeCode> =>
      Record.toEntries(streakBadgeThresholds).flatMap(([code, days]) =>
        length >= days ? [code] : [],
      ),
    FinishedSession: ({ part, kind }): ReadonlyArray<BadgeCode> => {
      if (kind === reviewStudySession) {
        return [
          part === writtenExamAccess ? firstWrittenReviewSessionBadge : firstOralReviewSessionBadge,
        ]
      }

      if (kind === regularStudySession) {
        return [part === writtenExamAccess ? firstWrittenSessionBadge : firstOralSessionBadge]
      }

      return []
    },
    PassedMockExam: (): ReadonlyArray<BadgeCode> => [firstPassedMockExamBadge],
  })

export const reachedStreakAchievements = (streak: Option.Option<StreakLength>) =>
  Option.toArray(Option.map(streak, length => LearningAchievement.StreakReached({ length })))

export const totalXpBadges = (total: LearningXp): ReadonlyArray<BadgeCode> =>
  Record.toEntries(totalXpBadgeThresholds).flatMap(([code, threshold]) =>
    total >= threshold ? [code] : [],
  )

export const completedRoundAwardOf = (
  trigger: RewardTrigger,
  part: ExamPart,
  round: LearningRoundNumber,
): XpAward => ({
  reason: completedRoundXpReason,
  userId: trigger.userId,
  pathId: trigger.pathId,
  examSessionId: trigger.examSessionId,
  amount: completedRoundXp,
  awardKey: `round:${trigger.pathId}:${part}:${round}`,
  awardedAt: trigger.at,
})

export const badgeAwardOf = (trigger: RewardTrigger, badgeCode: BadgeCode): BadgeXpAward => ({
  reason: badgeXpReason,
  badgeCode,
  userId: trigger.userId,
  pathId: trigger.pathId,
  examSessionId: trigger.examSessionId,
  amount: badgeRewards[badgeCode],
  awardKey: `badge:${badgeCode}`,
  awardedAt: trigger.at,
})
