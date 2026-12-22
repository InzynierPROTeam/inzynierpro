import type {
  EarnedBadge as EarnedBadgeDto,
  LearningRewards as LearningRewardsDto,
  XpHistoryEntry as XpHistoryEntryDto,
} from '@inzpro/api-contracts/modules/learning-xp/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'

import type { EarnedBadge, LearningRewards } from '../domain/LearningRewardModel.js'
import type { XpHistoryEntry } from '../domain/LearningXpModel.js'

export const toLearningRewardsDto = (rewards: LearningRewards): LearningRewardsDto => ({
  roundReward: Option.getOrNull(rewards.roundReward),
  badges: rewards.badges,
})

export const toEarnedBadgeDto = (badge: EarnedBadge): EarnedBadgeDto => ({
  code: badge.code,
  earnedAt: dateTimeUtcToUtcIsoDateTime(badge.earnedAt),
})

export const toXpHistoryEntryDto = (entry: XpHistoryEntry): XpHistoryEntryDto => ({
  reason: entry.reason,
  badgeCode: Option.getOrNull(entry.badgeCode),
  xp: entry.xp,
  awardCount: entry.awardCount,
  lastAwardedAt: dateTimeUtcToUtcIsoDateTime(entry.lastAwardedAt),
})
