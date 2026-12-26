import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import type {
  badgeXpReason,
  XpAwardCount,
  XpReason,
} from '@inzpro/domain/modules/learning-xp/xp-reason'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { type DateTime, type Option, Schema } from 'effect'

export const weeklyXp = 'week'
export const monthlyXp = 'month'
export const examSessionXp = 'exam_session'
export const allTimeXp = 'all_time'
export const xpPeriodKinds = [weeklyXp, monthlyXp, examSessionXp, allTimeXp] as const

export type XpPeriodKind = (typeof xpPeriodKinds)[number]

export const XpPeriodTotal = Schema.Struct({ total: LearningXp, reachedAt: DateTimeUtc })

export type XpPeriodTotal = typeof XpPeriodTotal.Type

export type XpPeriod = { readonly kind: XpPeriodKind; readonly key: string }

export const allTimeXpPeriod: XpPeriod = { kind: allTimeXp, key: 'all' }

export type XpPeriodAmount = XpPeriod & { readonly total: LearningXp }

export type XpPeriodStanding = XpPeriod & XpPeriodTotal

export const DailyXpAwardLimit = Schema.Int.check(Schema.isGreaterThan(0)).pipe(
  Schema.brand('DailyXpAwardLimit'),
)

export type DailyXpAwardLimit = typeof DailyXpAwardLimit.Type

export type XpAward = {
  readonly reason: XpReason
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly examSessionId: ExamSessionId
  readonly amount: LearningXp
  readonly awardKey: string
  readonly awardedAt: DateTime.Utc
}

export type BadgeXpAward = XpAward & {
  readonly reason: typeof badgeXpReason
  readonly badgeCode: BadgeCode
}

export type RecordedXp = Pick<XpAward, 'amount' | 'awardedAt' | 'examSessionId'> & {
  readonly recordedAt: DateTime.Utc
}

export type XpHistoryEntry = {
  readonly reason: XpReason
  readonly badgeCode: Option.Option<BadgeCode>
  readonly xp: LearningXp
  readonly awardCount: XpAwardCount
  readonly lastAwardedAt: DateTime.Utc
}
