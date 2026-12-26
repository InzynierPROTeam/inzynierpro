import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { XpReason } from '@inzpro/domain/modules/learning-xp/xp-reason'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { BridgeCount, DailyAnswerCount, StreakLength } from '@inzpro/domain/modules/streak/streak'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import { StreakBridgeReason } from '~backend/modules/gamification/domain/Streak.js'
import { xpPeriodKinds } from '~backend/modules/gamification/domain/XpAward.js'
import { studyDayColumn } from '~backend/runtime/database/StudyDayColumn.js'
import * as Table from '~backend/runtime/database/Table.js'

const timestamps = {
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}

class LearningStreakRow extends Model.Class<LearningStreakRow>(
  'backend/database/LearningStreakRow',
)({
  userId: UserId,
  currentStreak: StreakLength,
  longestStreak: StreakLength,
  lastQualifyingDay: studyDayColumn,
  ...timestamps,
}) {}

class DailyLearningActivityRow extends Model.Class<DailyLearningActivityRow>(
  'backend/database/DailyLearningActivityRow',
)({
  userId: UserId,
  studyDay: studyDayColumn,
  answerCount: DailyAnswerCount,
  qualifiedAt: Model.FieldOption(DateTimeUtc),
  ...timestamps,
}) {}

class StreakBridgeEventRow extends Model.Class<StreakBridgeEventRow>(
  'backend/database/StreakBridgeEventRow',
)({
  userId: UserId,
  eventKey: Schema.String,
  reason: StreakBridgeReason,
  studyDay: studyDayColumn,
  bridgeChange: Schema.Int,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class StreakBridgeBalanceRow extends Model.Class<StreakBridgeBalanceRow>(
  'backend/database/StreakBridgeBalanceRow',
)({
  userId: UserId,
  bridgeCount: BridgeCount,
  ...timestamps,
}) {}

export const learningStreaks = Table.make('learning_streaks', LearningStreakRow)

export const dailyLearningActivity = Table.make('daily_learning_activity', DailyLearningActivityRow)

export const streakBridgeEvents = Table.make('streak_bridge_events', StreakBridgeEventRow)

export const streakBridgeBalances = Table.make('streak_bridge_balances', StreakBridgeBalanceRow)

class XpEventRow extends Model.Class<XpEventRow>('backend/database/XpEventRow')({
  userId: UserId,
  awardKey: Schema.String,
  amount: LearningXp,
  reason: XpReason,
  badgeCode: Model.FieldOption(BadgeCode),
  awardedAt: DateTimeUtc,
  qualificationPathId: QualificationPathId,
  examSessionId: ExamSessionId,
  recordedAt: DateTimeUtc,
}) {}

class UserPeriodXpRow extends Model.Class<UserPeriodXpRow>('backend/database/UserPeriodXpRow')({
  userId: UserId,
  periodKind: Schema.Literals(xpPeriodKinds),
  periodKey: Schema.String,
  total: LearningXp,
  reachedAt: DateTimeUtc,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const xpEvents = Table.make('xp_events', XpEventRow)

export const userPeriodXp = Table.make('user_period_xp', UserPeriodXpRow)
