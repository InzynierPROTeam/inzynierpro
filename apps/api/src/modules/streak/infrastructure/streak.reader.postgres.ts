import { BridgeCount, DailyAnswerCount } from '@inzpro/domain/modules/streak/streak'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { toStreakReadError } from '~api/modules/streak/application/errors.js'
import { StreakReader } from '~api/modules/streak/application/streak.reader.js'

import { makeStreakStatements } from './streak.statements.postgres.js'

export const StreakReaderLive = Layer.effect(
  StreakReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeStreakStatements(sql)

    return StreakReader.of({
      streak: Effect.fn('StreakReader.streak')(function* (userId) {
        return yield* statements.findStreak(userId)
      }, toStreakReadError),
      dailyAnswerCount: Effect.fn('StreakReader.dailyAnswerCount')(function* (userId, studyDay) {
        const found = yield* statements.findAnswerCount({ userId, studyDay })

        return Option.match(found, {
          onNone: () => DailyAnswerCount.make(0),
          onSome: ({ answerCount }) => answerCount,
        })
      }, toStreakReadError),
      qualifyingDays: Effect.fn('StreakReader.qualifyingDays')(function* (userId) {
        const days = yield* statements.findQualifyingDays(userId)

        return days.map(({ studyDay }) => studyDay)
      }, toStreakReadError),
      bridgedDays: Effect.fn('StreakReader.bridgedDays')(function* (userId) {
        const days = yield* statements.findBridgedDays(userId)

        return days.map(({ studyDay }) => studyDay)
      }, toStreakReadError),
      bridgeCount: Effect.fn('StreakReader.bridgeCount')(function* (userId) {
        const found = yield* statements.findBridgeCount(userId)

        return Option.match(found, {
          onNone: () => BridgeCount.make(0),
          onSome: ({ bridgeCount }) => bridgeCount,
        })
      }, toStreakReadError),
    })
  }),
)
