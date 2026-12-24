import type {
  EarnedBadge as EarnedBadgeDto,
  XpHistoryEntry as XpHistoryEntryDto,
} from '@inzpro/api-contracts/modules/learning-xp/responses'
import type {
  Ranking as RankingDto,
  RankingEntry as RankingEntryDto,
} from '@inzpro/api-contracts/modules/rankings/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'

import type { LearningXpProgress } from '../application/ports/ProgressReader.js'
import type { Ranking, RankingEntry } from '../domain/Ranking.js'
import type { EarnedBadge } from '../domain/Reward.js'
import type { XpHistoryEntry } from '../domain/XpAward.js'

const toEarnedBadgeResponse = (badge: EarnedBadge): EarnedBadgeDto => ({
  code: badge.code,
  earnedAt: dateTimeUtcToUtcIsoDateTime(badge.earnedAt),
})

export const toXpHistoryEntryResponse = (entry: XpHistoryEntry): XpHistoryEntryDto => ({
  reason: entry.reason,
  badgeCode: Option.getOrNull(entry.badgeCode),
  xp: entry.xp,
  awardCount: entry.awardCount,
  lastAwardedAt: dateTimeUtcToUtcIsoDateTime(entry.lastAwardedAt),
})

export const toLearningXpResponse = ({ total, badges }: LearningXpProgress) => ({
  total,
  badges: badges.map(toEarnedBadgeResponse),
})

const toRankingEntryResponse = (entry: RankingEntry): RankingEntryDto => ({
  position: entry.position,
  userId: entry.userId,
  name: entry.name,
  image: Option.getOrNull(entry.image),
  xp: entry.xp,
  profileVisible: entry.profileVisible,
})

export const toRankingResponse = (ranking: Ranking): RankingDto => ({
  entries: ranking.entries.map(toRankingEntryResponse),
  viewer: Option.getOrNull(Option.map(ranking.viewer, toRankingEntryResponse)),
})
