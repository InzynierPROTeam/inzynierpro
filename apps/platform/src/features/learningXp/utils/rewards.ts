import type {
  LearningRewards,
  LearningXpResponse,
} from '@inzpro/api-contracts/modules/learning-xp/responses'
import type { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { type ExamPart, writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'

import { badgeNames, celebratesBadge, isStreakBadge } from '../config/badges'
import { formatBricks } from './bricks'

type RewardToast = {
  readonly type: 'success'
  readonly title: string
  readonly description: string
}

export const roundRewardTitle = (part: ExamPart) =>
  part === writtenExamAccess ? 'Cały materiał pisemny za Tobą!' : 'Cały materiał ustny za Tobą!'

export const celebratedBadge = ({ badges }: LearningRewards) =>
  badges.find(({ code }) => celebratesBadge(code) && !isStreakBadge(code)) ??
  badges.findLast(({ code }) => isStreakBadge(code))

export const learningRewardToasts = ({
  roundReward,
  badges,
}: LearningRewards): ReadonlyArray<RewardToast> => [
  ...(roundReward === null
    ? []
    : [
        {
          type: 'success' as const,
          title: roundRewardTitle(roundReward.part),
          description: `+${formatBricks(roundReward.xp)}`,
        },
      ]),
  ...badges.map(badge => ({
    type: 'success' as const,
    title: `Nowa odznaka: ${badgeNames[badge.code]}`,
    description: `+${formatBricks(badge.xp)}`,
  })),
]

export type EarnedLearningXp = {
  readonly awardedXp?: LearningXp
  readonly rewards: LearningRewards
}

export const earnedXpOf = ({ awardedXp = LearningXp.make(0), rewards }: EarnedLearningXp) =>
  LearningXp.make(
    rewards.badges.reduce(
      (total, badge) => total + badge.xp,
      awardedXp + (rewards.roundReward?.xp ?? 0),
    ),
  )

export const withEarnedXp = (
  current: LearningXpResponse,
  earned: EarnedLearningXp,
  earnedAt: UtcIsoDateTime,
): LearningXpResponse => ({
  total: LearningXp.make(current.total + earnedXpOf(earned)),
  badges: [
    ...current.badges,
    ...earned.rewards.badges
      .filter(badge => !current.badges.some(({ code }) => code === badge.code))
      .map(({ code }) => ({ code, earnedAt })),
  ],
})
