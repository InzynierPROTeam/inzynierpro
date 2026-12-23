import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { badgeXpReason, XpAwardCount, XpReason } from '@inzpro/domain/modules/learning-xp/xp-reason'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { cursorQuery } from '~backend/database/CursorPagination.js'
import * as Table from '~backend/database/Table.js'
import { userPeriodXp, xpEvents } from '~backend/database/tables/gamification.js'

import { DailyXpAwardLimit, xpPeriodKinds } from '../domain/LearningXpModel.js'

const periodTotal = Table.select(userPeriodXp.pick('total', 'reachedAt'))

const earnedBadge = Table.select({
  code: Table.expression(BadgeCode)`${xpEvents.badgeCode}`,
  earnedAt: xpEvents.awardedAt,
})

const recordedAward = Table.select(xpEvents.pick('awardKey'))

const XpHistoryRow = Schema.Struct({
  reason: XpReason,
  badgeCode: Schema.OptionFromNullOr(BadgeCode),
  xp: LearningXp,
  awardCount: XpAwardCount,
  lastAwardedAt: DateTimeUtc,
  badgeKey: Schema.String,
})

const awardedColumns = [
  'userId',
  'amount',
  'reason',
  'awardKey',
  'awardedAt',
  'qualificationPathId',
  'examSessionId',
] as const

const excludedTotal = userPeriodXp.as('excluded')

export const makeXpStatements = (sql: SqlClient.SqlClient) => ({
  findPeriodTotal: SqlSchema.findOneOption({
    Request: Schema.Struct({
      userId: UserId,
      kind: Schema.Literals(xpPeriodKinds),
      key: Schema.String,
    }),
    Result: periodTotal.Result,
    execute: ({ userId, kind, key }) => sql`
      SELECT ${periodTotal.columns}
      FROM ${userPeriodXp}
      WHERE ${userPeriodXp.userId} = ${userId}
        AND ${userPeriodXp.periodKind} = ${kind}
        AND ${userPeriodXp.periodKey} = ${key}
      LIMIT 1
    `,
  }),
  findEarnedBadges: SqlSchema.findAll({
    Request: UserId,
    Result: earnedBadge.Result,
    execute: userId => sql`
      SELECT ${earnedBadge.columns}
      FROM ${xpEvents}
      WHERE ${xpEvents.userId} = ${userId}
        AND ${xpEvents.reason} = ${badgeXpReason}
      ORDER BY ${xpEvents.awardedAt}, ${xpEvents.badgeCode}
    `,
  }),
  paginateHistory: cursorQuery(sql, {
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
  addAwardEvent: SqlSchema.findOneOption({
    Request: Schema.Struct({
      ...xpEvents.insertSchema(...awardedColumns).fields,
      dailyLimit: Schema.NullOr(DailyXpAwardLimit),
      studyDate: Schema.String,
    }),
    Result: recordedAward.Result,
    execute: ({ dailyLimit, studyDate, ...award }) => sql`
      INSERT INTO ${xpEvents} (${Table.names(
        xpEvents.userId,
        xpEvents.amount,
        xpEvents.reason,
        xpEvents.awardKey,
        xpEvents.awardedAt,
        xpEvents.qualificationPathId,
        xpEvents.examSessionId,
      )})
      SELECT ${award.userId}, ${award.amount}, ${award.reason}, ${award.awardKey}, ${award.awardedAt}, ${award.qualificationPathId}, ${award.examSessionId}
      WHERE ${dailyLimit}::integer IS NULL
        OR (
          SELECT COUNT(*)
          FROM ${xpEvents}
          WHERE ${xpEvents.userId} = ${award.userId}
            AND ${xpEvents.reason} = ${award.reason}
            AND ${xpEvents.awardedAt} >= (${studyDate}::date::timestamp AT TIME ZONE 'Europe/Warsaw')
            AND ${xpEvents.awardedAt} < ((${studyDate}::date + 1)::timestamp AT TIME ZONE 'Europe/Warsaw')
        ) < ${dailyLimit}
      ON CONFLICT (${Table.names(xpEvents.userId, xpEvents.awardKey)}) DO NOTHING
      RETURNING ${recordedAward.columns}
    `,
  }),
  addBatchedAwardEvent: SqlSchema.findAll({
    Request: Schema.NonEmptyArray(xpEvents.insertSchema(...awardedColumns)),
    Result: recordedAward.Result,
    execute: values => sql`
      INSERT INTO ${xpEvents} ${sql.insert(values)}
      ON CONFLICT (${Table.names(xpEvents.userId, xpEvents.awardKey)}) DO NOTHING
      RETURNING ${recordedAward.columns}
    `,
  }),
  addBadgeAwardEvent: SqlSchema.findOneOption({
    Request: xpEvents.insertSchema(...awardedColumns, 'badgeCode'),
    Result: recordedAward.Result,
    execute: values => sql`
      INSERT INTO ${xpEvents} ${sql.insert(values)}
      ON CONFLICT (${Table.names(xpEvents.userId, xpEvents.awardKey)}) DO NOTHING
      RETURNING ${recordedAward.columns}
    `,
  }),
  addPeriodXp: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      userPeriodXp.insertSchema('userId', 'periodKind', 'periodKey', 'total', 'reachedAt'),
    ),
    execute: values => sql`
      INSERT INTO ${userPeriodXp} ${sql.insert(values)}
      ON CONFLICT (${Table.names(userPeriodXp.userId, userPeriodXp.periodKind, userPeriodXp.periodKey)}) DO UPDATE
      SET
        ${Table.names(userPeriodXp.total)} = ${userPeriodXp.total} + ${excludedTotal.total},
        ${Table.names(userPeriodXp.reachedAt)} = GREATEST(${userPeriodXp.reachedAt}, ${excludedTotal.reachedAt})
    `,
  }),
  deletePeriodXp: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      DELETE FROM ${userPeriodXp}
      WHERE ${userPeriodXp.userId} = ${userId}
    `,
  }),
  deleteEvents: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      DELETE FROM ${xpEvents}
      WHERE ${xpEvents.userId} = ${userId}
    `,
  }),
})
