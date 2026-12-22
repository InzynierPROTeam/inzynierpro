import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { BridgeCount, DailyAnswerCount, StreakLength } from '@inzpro/domain/modules/streak/streak'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import * as Table from '~backend/database/Table.js'
import { StreakBridgeReason } from '~backend/modules/streak/domain/StreakModel.js'

const timestamps = {
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}

class LearningStreakRow extends Model.Class<LearningStreakRow>('api/database/LearningStreakRow')({
  userId: UserId,
  currentStreak: StreakLength,
  longestStreak: StreakLength,
  lastQualifyingDay: DateTimeUtc,
  ...timestamps,
}) {}

class DailyLearningActivityRow extends Model.Class<DailyLearningActivityRow>(
  'api/database/DailyLearningActivityRow',
)({
  userId: UserId,
  studyDay: DateTimeUtc,
  answerCount: DailyAnswerCount,
  qualifiedAt: Model.FieldOption(DateTimeUtc),
  ...timestamps,
}) {}

class StreakBridgeEventRow extends Model.Class<StreakBridgeEventRow>(
  'api/database/StreakBridgeEventRow',
)({
  userId: UserId,
  eventKey: Schema.String,
  reason: StreakBridgeReason,
  studyDay: DateTimeUtc,
  bridgeChange: Schema.Int,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class StreakBridgeBalanceRow extends Model.Class<StreakBridgeBalanceRow>(
  'api/database/StreakBridgeBalanceRow',
)({
  userId: UserId,
  bridgeCount: BridgeCount,
  ...timestamps,
}) {}

export const learningStreaks = Table.make('learning_streaks', LearningStreakRow)

export const dailyLearningActivity = Table.make('daily_learning_activity', DailyLearningActivityRow)

export const streakBridgeEvents = Table.make('streak_bridge_events', StreakBridgeEventRow)

export const streakBridgeBalances = Table.make('streak_bridge_balances', StreakBridgeBalanceRow)
