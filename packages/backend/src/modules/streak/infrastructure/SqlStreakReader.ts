import { BridgeCount, DailyAnswerCount } from '@inzpro/domain/modules/streak/streak'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { StreakReader } from '~backend/modules/streak/application/StreakReader.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeStreakStatements } from './StreakStatements.js'

export const layer = Layer.effect(
  StreakReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeStreakStatements(sql)

    return StreakReader.of({
      streak: Effect.fn('StreakReader.streak')(function* (userId) {
        return yield* statements.findStreak(userId)
      }, InfrastructureError.wrap('StreakReader')),
      dailyAnswerCount: Effect.fn('StreakReader.dailyAnswerCount')(function* (userId, studyDay) {
        const found = yield* statements.findAnswerCount({ userId, studyDay })

        return Option.match(found, {
          onNone: () => DailyAnswerCount.make(0),
          onSome: ({ answerCount }) => answerCount,
        })
      }, InfrastructureError.wrap('StreakReader')),
      qualifyingDays: Effect.fn('StreakReader.qualifyingDays')(function* (userId) {
        const days = yield* statements.findQualifyingDays(userId)

        return days.map(({ studyDay }) => studyDay)
      }, InfrastructureError.wrap('StreakReader')),
      bridgedDays: Effect.fn('StreakReader.bridgedDays')(function* (userId) {
        const days = yield* statements.findBridgedDays(userId)

        return days.map(({ studyDay }) => studyDay)
      }, InfrastructureError.wrap('StreakReader')),
      bridgeCount: Effect.fn('StreakReader.bridgeCount')(function* (userId) {
        const found = yield* statements.findBridgeCount(userId)

        return Option.match(found, {
          onNone: () => BridgeCount.make(0),
          onSome: ({ bridgeCount }) => bridgeCount,
        })
      }, InfrastructureError.wrap('StreakReader')),
    })
  }),
)
