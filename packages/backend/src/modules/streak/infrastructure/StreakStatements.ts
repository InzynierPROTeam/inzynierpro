import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import {
  dailyLearningActivity,
  learningStreaks,
  streakBridgeBalances,
  streakBridgeEvents,
} from '~backend/database/tables/gamification.js'
import { missedDayBridge } from '~backend/modules/streak/domain/StreakModel.js'

const streakRecord = Table.select(
  learningStreaks.pick('currentStreak', 'longestStreak', 'lastQualifyingDay'),
)

const answerCount = Table.select(dailyLearningActivity.pick('answerCount'))

const qualifyingDay = Table.select(dailyLearningActivity.pick('studyDay'))

const bridgedDay = Table.select(streakBridgeEvents.pick('studyDay'))

const bridgeBalance = Table.select(streakBridgeBalances.pick('bridgeCount'))

const dailyActivity = Table.select({
  ...dailyLearningActivity.pick('answerCount'),
  isQualifying: Table.expression(Schema.Boolean)`${dailyLearningActivity.qualifiedAt} IS NOT NULL`,
})

const recordedBridgeEvent = Table.select(streakBridgeEvents.pick('eventKey'))

const UserDay = Schema.Struct({ userId: UserId, studyDay: DateTimeUtc })

const excludedActivity = dailyLearningActivity.as('excluded')

export const makeStreakStatements = (sql: SqlClient.SqlClient) => ({
  findStreak: SqlSchema.findOneOption({
    Request: UserId,
    Result: streakRecord.Result,
    execute: userId => sql`
      SELECT ${streakRecord.columns}
      FROM ${learningStreaks}
      WHERE ${learningStreaks.userId} = ${userId}
      LIMIT 1
    `,
  }),
  findAnswerCount: SqlSchema.findOneOption({
    Request: UserDay,
    Result: answerCount.Result,
    execute: ({ userId, studyDay }) => sql`
      SELECT ${answerCount.columns}
      FROM ${dailyLearningActivity}
      WHERE ${dailyLearningActivity.userId} = ${userId}
        AND ${dailyLearningActivity.studyDay} = ${studyDay}
      LIMIT 1
    `,
  }),
  findQualifyingDays: SqlSchema.findAll({
    Request: UserId,
    Result: qualifyingDay.Result,
    execute: userId => sql`
      SELECT ${qualifyingDay.columns}
      FROM ${dailyLearningActivity}
      WHERE ${dailyLearningActivity.userId} = ${userId}
        AND ${dailyLearningActivity.qualifiedAt} IS NOT NULL
      ORDER BY ${dailyLearningActivity.studyDay}
    `,
  }),
  findBridgedDays: SqlSchema.findAll({
    Request: UserId,
    Result: bridgedDay.Result,
    execute: userId => sql`
      SELECT ${bridgedDay.columns}
      FROM ${streakBridgeEvents}
      WHERE ${streakBridgeEvents.userId} = ${userId}
        AND ${streakBridgeEvents.reason} = ${missedDayBridge}
      ORDER BY ${streakBridgeEvents.studyDay}
    `,
  }),
  findBridgeCount: SqlSchema.findOneOption({
    Request: UserId,
    Result: bridgeBalance.Result,
    execute: userId => sql`
      SELECT ${bridgeBalance.columns}
      FROM ${streakBridgeBalances}
      WHERE ${streakBridgeBalances.userId} = ${userId}
      LIMIT 1
    `,
  }),
  addDailyAnswers: SqlSchema.findOne({
    Request: dailyLearningActivity.insertSchema('userId', 'studyDay', 'answerCount'),
    Result: dailyActivity.Result,
    execute: values => sql`
      INSERT INTO ${dailyLearningActivity} ${sql.insert(values)}
      ON CONFLICT (${Table.names(dailyLearningActivity.userId, dailyLearningActivity.studyDay)}) DO UPDATE
      SET ${Table.names(dailyLearningActivity.answerCount)} = ${dailyLearningActivity.answerCount} + ${excludedActivity.answerCount}
      RETURNING ${dailyActivity.columns}
    `,
  }),
  markQualifyingDay: SqlSchema.void({
    Request: UserDay,
    execute: ({ userId, studyDay }) => sql`
      UPDATE ${dailyLearningActivity}
      SET ${Table.names(dailyLearningActivity.qualifiedAt)} = COALESCE(${dailyLearningActivity.qualifiedAt}, CLOCK_TIMESTAMP())
      WHERE ${dailyLearningActivity.userId} = ${userId}
        AND ${dailyLearningActivity.studyDay} = ${studyDay}
    `,
  }),
  storeStreak: SqlSchema.void({
    Request: learningStreaks.insertSchema(
      'userId',
      'currentStreak',
      'longestStreak',
      'lastQualifyingDay',
    ),
    execute: values => sql`
      INSERT INTO ${learningStreaks} ${sql.insert(values)}
      ON CONFLICT (${Table.names(learningStreaks.userId)}) DO UPDATE
      SET ${Table.assignExcluded(
        learningStreaks.currentStreak,
        learningStreaks.longestStreak,
        learningStreaks.lastQualifyingDay,
      )}
    `,
  }),
  addBridgeEvent: SqlSchema.findOneOption({
    Request: streakBridgeEvents.insertSchema(
      'userId',
      'eventKey',
      'reason',
      'studyDay',
      'bridgeChange',
    ),
    Result: recordedBridgeEvent.Result,
    execute: values => sql`
      INSERT INTO ${streakBridgeEvents} ${sql.insert(values)}
      ON CONFLICT (${Table.names(streakBridgeEvents.userId, streakBridgeEvents.eventKey)}) DO NOTHING
      RETURNING ${recordedBridgeEvent.columns}
    `,
  }),
  storeBridgeCount: SqlSchema.void({
    Request: streakBridgeBalances.insertSchema('userId', 'bridgeCount'),
    execute: values => sql`
      INSERT INTO ${streakBridgeBalances} ${sql.insert(values)}
      ON CONFLICT (${Table.names(streakBridgeBalances.userId)}) DO UPDATE
      SET ${Table.assignExcluded(streakBridgeBalances.bridgeCount)}
    `,
  }),
  deleteBridgeEvents: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      DELETE FROM ${streakBridgeEvents}
      WHERE ${streakBridgeEvents.userId} = ${userId}
    `,
  }),
  deleteBridgeBalance: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      DELETE FROM ${streakBridgeBalances}
      WHERE ${streakBridgeBalances.userId} = ${userId}
    `,
  }),
  deleteStreak: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      DELETE FROM ${learningStreaks}
      WHERE ${learningStreaks.userId} = ${userId}
    `,
  }),
  deleteDailyActivity: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      DELETE FROM ${dailyLearningActivity}
      WHERE ${dailyLearningActivity.userId} = ${userId}
    `,
  }),
})
