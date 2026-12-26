import { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { userPeriodXp, xpEvents } from '~backend/database/tables/gamification.js'
import { studyDayColumn } from '~backend/runtime/database/StudyDayColumn.js'
import * as Table from '~backend/runtime/database/Table.js'

import { DailyXpAwardLimit, xpPeriodKinds } from '../../domain/XpAward.js'

const awardedColumns = [
  'userId',
  'amount',
  'reason',
  'badgeCode',
  'awardKey',
  'awardedAt',
  'qualificationPathId',
  'examSessionId',
  'recordedAt',
] as const

const AwardRow = xpEvents.insertSchema(...awardedColumns)

const recordedAward = Table.select(xpEvents.pick('awardKey'))

const periodTotal = Table.select(userPeriodXp.pick('total', 'reachedAt'))

const excludedTotal = userPeriodXp.as('excluded')

const ledgerUser = Table.select(xpEvents.pick('userId'))

const ledgerEntry = Table.select(
  xpEvents.pick('amount', 'awardedAt', 'examSessionId', 'recordedAt'),
)

const standing = Table.select(userPeriodXp.pick('periodKind', 'periodKey', 'total', 'reachedAt'))

export const makeXpLedgerStatements = (sql: SqlClient.SqlClient) => ({
  addAwardEvent: SqlSchema.findAll({
    Request: Schema.NonEmptyArray(AwardRow),
    Result: recordedAward.Result,
    execute: values => sql`
      INSERT INTO ${xpEvents} ${sql.insert(values)}
      ON CONFLICT (${Table.names(xpEvents.userId, xpEvents.awardKey)}) DO NOTHING
      RETURNING ${recordedAward.columns}
    `,
  }),
  addLimitedAwardEvent: SqlSchema.findOneOption({
    Request: Schema.Struct({
      ...AwardRow.fields,
      dailyLimit: DailyXpAwardLimit,
      studyDay: studyDayColumn,
    }),
    Result: recordedAward.Result,
    execute: ({ dailyLimit, studyDay, ...award }) => sql`
      INSERT INTO ${xpEvents} (${Table.names(
        xpEvents.userId,
        xpEvents.amount,
        xpEvents.reason,
        xpEvents.awardKey,
        xpEvents.awardedAt,
        xpEvents.qualificationPathId,
        xpEvents.examSessionId,
        xpEvents.recordedAt,
      )})
      SELECT ${award.userId}, ${award.amount}, ${award.reason}, ${award.awardKey}, ${award.awardedAt}, ${award.qualificationPathId}, ${award.examSessionId}, ${award.recordedAt}
      WHERE (
          SELECT COUNT(*)
          FROM ${xpEvents}
          WHERE ${xpEvents.userId} = ${award.userId}
            AND ${xpEvents.reason} = ${award.reason}
            AND ${xpEvents.awardedAt} >= (${studyDay}::date::timestamp AT TIME ZONE 'Europe/Warsaw')
            AND ${xpEvents.awardedAt} < ((${studyDay}::date + 1)::timestamp AT TIME ZONE 'Europe/Warsaw')
        ) < ${dailyLimit}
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
    `,
  }),
  findUserIds: SqlSchema.findAll({
    Request: Schema.Void,
    Result: ledgerUser.Result,
    execute: () => sql`
      SELECT ${ledgerUser.columns}
      FROM ${xpEvents}
      UNION
      SELECT ${userPeriodXp.userId}
      FROM ${userPeriodXp}
      ORDER BY 1
    `,
  }),
  lockPeriodTotals: SqlSchema.void({
    Request: Schema.Void,
    execute: () => sql`LOCK TABLE ${userPeriodXp} IN EXCLUSIVE MODE`,
  }),
  findLedger: SqlSchema.findAll({
    Request: UserId,
    Result: ledgerEntry.Result,
    execute: userId => sql`
      SELECT ${ledgerEntry.columns}
      FROM ${xpEvents}
      WHERE ${xpEvents.userId} = ${userId}
    `,
  }),
  findStandings: SqlSchema.findAll({
    Request: UserId,
    Result: standing.Result,
    execute: userId => sql`
      SELECT ${standing.columns}
      FROM ${userPeriodXp}
      WHERE ${userPeriodXp.userId} = ${userId}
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
