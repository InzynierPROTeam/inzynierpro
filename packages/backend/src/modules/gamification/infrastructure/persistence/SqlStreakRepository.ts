import { BridgeCount } from '@inzpro/domain/modules/streak/streak'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { StreakRepository } from '../../application/ports/StreakRepository.js'
import { makeStreakStatements } from './StreakStatements.js'

export const layer = Layer.effect(
  StreakRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeStreakStatements(sql)

    return StreakRepository.of({
      addDailyAnswers: Effect.fn('Gamification.SqlStreakRepository.addDailyAnswers')(function* (
        userId,
        studyDay,
        answerCount,
      ) {
        return yield* statements.addDailyAnswers({ userId, studyDay, answerCount })
      }, InfrastructureError.wrap('StreakRepository')),
      markQualifyingDay: Effect.fn('Gamification.SqlStreakRepository.markQualifyingDay')(function* (
        userId,
        studyDay,
        qualifiedAt,
      ) {
        yield* statements.markQualifyingDay({ userId, studyDay, qualifiedAt })
      }, InfrastructureError.wrap('StreakRepository')),
      findStreak: Effect.fn('Gamification.SqlStreakRepository.findStreak')(function* (userId) {
        return yield* statements.findStreak(userId)
      }, InfrastructureError.wrap('StreakRepository')),
      qualifyingDays: Effect.fn('Gamification.SqlStreakRepository.qualifyingDays')(function* (
        userId,
      ) {
        const days = yield* statements.findQualifyingDays(userId)

        return days.map(({ studyDay }) => studyDay)
      }, InfrastructureError.wrap('StreakRepository')),
      bridgedDays: Effect.fn('Gamification.SqlStreakRepository.bridgedDays')(function* (userId) {
        const days = yield* statements.findBridgedDays(userId)

        return days.map(({ studyDay }) => studyDay)
      }, InfrastructureError.wrap('StreakRepository')),
      bridgeCount: Effect.fn('Gamification.SqlStreakRepository.bridgeCount')(function* (userId) {
        const found = yield* statements.findBridgeCount(userId)

        return Option.match(found, {
          onNone: () => BridgeCount.make(0),
          onSome: ({ bridgeCount }) => bridgeCount,
        })
      }, InfrastructureError.wrap('StreakRepository')),
      storeStreak: Effect.fn('Gamification.SqlStreakRepository.storeStreak')(function* (
        userId,
        record,
      ) {
        yield* statements.storeStreak({ userId, ...record })
      }, InfrastructureError.wrap('StreakRepository')),
      recordBridgeEvent: Effect.fn('Gamification.SqlStreakRepository.recordBridgeEvent')(function* (
        userId,
        { key, ...event },
      ) {
        const recorded = yield* statements.addBridgeEvent({ userId, eventKey: key, ...event })

        return Option.isSome(recorded)
      }, InfrastructureError.wrap('StreakRepository')),
      storeBridgeCount: Effect.fn('Gamification.SqlStreakRepository.storeBridgeCount')(function* (
        userId,
        bridgeCount,
      ) {
        yield* statements.storeBridgeCount({ userId, bridgeCount })
      }, InfrastructureError.wrap('StreakRepository')),
      deleteAccount: Effect.fn('Gamification.SqlStreakRepository.deleteAccount')(function* (
        userId,
      ) {
        yield* statements.deleteBridgeEvents(userId)
        yield* statements.deleteBridgeBalance(userId)
        yield* statements.deleteStreak(userId)
        yield* statements.deleteDailyActivity(userId)
      }, InfrastructureError.wrap('StreakRepository')),
    })
  }),
)
