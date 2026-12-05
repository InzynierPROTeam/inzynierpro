import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { XpAwardCount, XpReason } from '@inzpro/domain/modules/learning-xp/xp-reason'
import { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { Schema } from 'effect'
import { CursorPaginatedResponse } from '~api-contracts/utils/pagination.js'

export const EarnedBadge = Schema.Struct({ code: BadgeCode, earnedAt: UtcIsoDateTime })

export type EarnedBadge = typeof EarnedBadge.Type

export const LearningXpResponse = Schema.Struct({
  total: LearningXp,
  badges: Schema.Array(EarnedBadge),
})

export type LearningXpResponse = typeof LearningXpResponse.Type

export const XpHistoryEntry = Schema.Struct({
  reason: XpReason,
  badgeCode: Schema.NullOr(BadgeCode),
  xp: LearningXp,
  awardCount: XpAwardCount,
  lastAwardedAt: UtcIsoDateTime,
})

export type XpHistoryEntry = typeof XpHistoryEntry.Type

export const XpHistoryResponse = CursorPaginatedResponse(XpHistoryEntry)

export type XpHistoryResponse = typeof XpHistoryResponse.Type

export const GrantedBadge = Schema.Struct({ code: BadgeCode, xp: LearningXp })

export type GrantedBadge = typeof GrantedBadge.Type

export const RoundReward = Schema.Struct({ part: ExamPart, xp: LearningXp })

export type RoundReward = typeof RoundReward.Type

// CONTRACT: Only rewards first granted by this request; a retry reports none.
export const LearningRewards = Schema.Struct({
  roundReward: Schema.NullOr(RoundReward),
  badges: Schema.Array(GrantedBadge),
})

export type LearningRewards = typeof LearningRewards.Type
