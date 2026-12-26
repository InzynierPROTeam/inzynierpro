import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { badgeXpReason, XpAwardCount, XpReason } from '@inzpro/domain/modules/learning-xp/xp-reason'
import { BridgeCount, DailyAnswerCount, StreakLength } from '@inzpro/domain/modules/streak/streak'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  dailyLearningActivity,
  learningStreaks,
  streakBridgeBalances,
  userPeriodXp,
  xpEvents,
} from '~backend/database/tables/gamification.js'
import { cursorQuery } from '~backend/runtime/database/CursorPagination.js'
import { studyDayColumn } from '~backend/runtime/database/StudyDayColumn.js'
import * as Table from '~backend/runtime/database/Table.js'

import { allTimeXpPeriod } from '../../domain/XpAward.js'

const learningXpRow = Table.select({
  total: Table.expression(LearningXp)`COALESCE(${userPeriodXp.total}, 0)`,
  code: Table.expression(Schema.NullOr(BadgeCode))`${xpEvents.badgeCode}`,
  earnedAt: Table.expression(Schema.NullOr(DateTimeUtc))`${xpEvents.awardedAt}`,
})

const streakStateRow = Table.select({
  currentStreak: Table.expression(Schema.NullOr(StreakLength))`${learningStreaks.currentStreak}`,
  longestStreak: Table.expression(Schema.NullOr(StreakLength))`${learningStreaks.longestStreak}`,
  lastQualifyingDay: Table.expression(
    Schema.NullOr(studyDayColumn),
  )`${learningStreaks.lastQualifyingDay}`,
  todayAnswerCount: Table.expression(
    DailyAnswerCount,
  )`COALESCE(${dailyLearningActivity.answerCount}, 0)`,
  bridgeCount: Table.expression(BridgeCount)`COALESCE(${streakBridgeBalances.bridgeCount}, 0)`,
})

const XpHistoryRow = Schema.Struct({
  reason: XpReason,
  badgeCode: Schema.OptionFromNullOr(BadgeCode),
  xp: LearningXp,
  awardCount: XpAwardCount,
  lastAwardedAt: DateTimeUtc,
  badgeKey: Schema.String,
})

export const makeProgressReadStatements = (sql: SqlClient.SqlClient) => ({
  findLearningXp: SqlSchema.findAll({
    Request: UserId,
    Result: learningXpRow.Result,
    execute: userId => sql`
      SELECT ${learningXpRow.columns}
      FROM (SELECT 1) AS account
      LEFT JOIN ${userPeriodXp} ON ${userPeriodXp.userId} = ${userId}
        AND ${userPeriodXp.periodKind} = ${allTimeXpPeriod.kind}
        AND ${userPeriodXp.periodKey} = ${allTimeXpPeriod.key}
      LEFT JOIN ${xpEvents} ON ${xpEvents.userId} = ${userId}
        AND ${xpEvents.reason} = ${badgeXpReason}
      ORDER BY ${xpEvents.awardedAt}, ${xpEvents.badgeCode}
    `,
  }),
  findStreakState: SqlSchema.findOne({
    Request: Schema.Struct({ userId: UserId, today: studyDayColumn }),
    Result: streakStateRow.Result,
    execute: ({ userId, today }) => sql`
      SELECT ${streakStateRow.columns}
      FROM (SELECT 1) AS account
      LEFT JOIN ${learningStreaks} ON ${learningStreaks.userId} = ${userId}
      LEFT JOIN ${dailyLearningActivity} ON ${dailyLearningActivity.userId} = ${userId}
        AND ${dailyLearningActivity.studyDay} = ${today}
      LEFT JOIN ${streakBridgeBalances} ON ${streakBridgeBalances.userId} = ${userId}
    `,
  }),
  paginateXpHistory: cursorQuery(sql, {
    Request: Schema.Struct({ userId: UserId }),
    Result: XpHistoryRow,
    key: Schema.Struct({ lastAwardedAt: DateTimeUtc, reason: XpReason, badgeKey: Schema.String }),
    order: [
      ['lastAwardedAt', sql`last_awarded_at`, 'desc'],
      ['reason', sql`reason`, 'desc'],
      ['badgeKey', sql`badge_key`, 'desc'],
    ],
    rows: ({ userId }, window) => sql`
      SELECT reason, badge_code, badge_key, xp, award_count, last_awarded_at
      FROM (
        SELECT
          ${xpEvents.reason},
          ${xpEvents.badgeCode},
          COALESCE(${xpEvents.badgeCode}, '') AS badge_key,
          SUM(${xpEvents.amount})::integer AS xp,
          COUNT(*)::integer AS award_count,
          MAX(${xpEvents.awardedAt}) AS last_awarded_at
        FROM ${xpEvents}
        WHERE ${xpEvents.userId} = ${userId}
        GROUP BY (${xpEvents.awardedAt} AT TIME ZONE 'Europe/Warsaw')::date, ${xpEvents.reason}, ${xpEvents.badgeCode}
      ) history
      WHERE ${window.after}
      ORDER BY ${window.orderBy}
      LIMIT ${window.limit}
    `,
  }),
})
