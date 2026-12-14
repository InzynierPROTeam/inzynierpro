import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { toStreakWriteError } from '~api/modules/streak/application/errors.js'
import { StreakRepository } from '~api/modules/streak/application/streak.repository.js'

import { makeStreakStatements } from './streak.statements.postgres.js'

export const StreakRepositoryLive = Layer.effect(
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
      }, toStreakWriteError),
      markQualifyingDay: Effect.fn('StreakRepository.markQualifyingDay')(function* (
        userId,
        studyDay,
      ) {
        yield* statements.markQualifyingDay({ userId, studyDay })
      }, toStreakWriteError),
      storeStreak: Effect.fn('StreakRepository.storeStreak')(function* (userId, record) {
        yield* statements.storeStreak({ userId, ...record })
      }, toStreakWriteError),
      recordBridgeEvent: Effect.fn('StreakRepository.recordBridgeEvent')(function* (
        userId,
        { key, ...event },
      ) {
        const recorded = yield* statements.addBridgeEvent({ userId, eventKey: key, ...event })

        return Option.isSome(recorded)
      }, toStreakWriteError),
      storeBridgeCount: Effect.fn('StreakRepository.storeBridgeCount')(function* (
        userId,
        bridgeCount,
      ) {
        yield* statements.storeBridgeCount({ userId, bridgeCount })
      }, toStreakWriteError),
      deleteAccountStreak: Effect.fn('StreakRepository.deleteAccountStreak')(function* (userId) {
        yield* statements.deleteBridgeEvents(userId)
        yield* statements.deleteBridgeBalance(userId)
        yield* statements.deleteStreak(userId)
        yield* statements.deleteDailyActivity(userId)
      }, toStreakWriteError),
    })
  }),
)
