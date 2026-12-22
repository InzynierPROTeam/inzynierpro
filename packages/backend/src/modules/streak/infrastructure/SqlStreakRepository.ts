import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { StreakRepository } from '~backend/modules/streak/application/StreakRepository.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeStreakStatements } from './StreakStatements.js'

export const layer = Layer.effect(
  StreakRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeStreakStatements(sql)

    return StreakRepository.of({
      addDailyAnswers: Effect.fn('StreakRepository.addDailyAnswers')(function* (
        userId,
        studyDay,
        answerCount,
      ) {
        return yield* statements.addDailyAnswers({ userId, studyDay, answerCount })
      }, InfrastructureError.wrap('StreakRepository')),
      markQualifyingDay: Effect.fn('StreakRepository.markQualifyingDay')(function* (
        userId,
        studyDay,
      ) {
        yield* statements.markQualifyingDay({ userId, studyDay })
      }, InfrastructureError.wrap('StreakRepository')),
      storeStreak: Effect.fn('StreakRepository.storeStreak')(function* (userId, record) {
        yield* statements.storeStreak({ userId, ...record })
      }, InfrastructureError.wrap('StreakRepository')),
      recordBridgeEvent: Effect.fn('StreakRepository.recordBridgeEvent')(function* (
        userId,
        { key, ...event },
      ) {
        const recorded = yield* statements.addBridgeEvent({ userId, eventKey: key, ...event })

        return Option.isSome(recorded)
      }, InfrastructureError.wrap('StreakRepository')),
      storeBridgeCount: Effect.fn('StreakRepository.storeBridgeCount')(function* (
        userId,
        bridgeCount,
      ) {
        yield* statements.storeBridgeCount({ userId, bridgeCount })
      }, InfrastructureError.wrap('StreakRepository')),
      deleteAccountStreak: Effect.fn('StreakRepository.deleteAccountStreak')(function* (userId) {
        yield* statements.deleteBridgeEvents(userId)
        yield* statements.deleteBridgeBalance(userId)
        yield* statements.deleteStreak(userId)
        yield* statements.deleteDailyActivity(userId)
      }, InfrastructureError.wrap('StreakRepository')),
    })
  }),
)
