import { expect } from '@effect/vitest'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { BridgeCount, DailyAnswerCount, StreakLength } from '@inzpro/domain/modules/streak/streak'
import { DateTime, Effect, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { StreakRepository } from '../../application/ports/StreakRepository.js'
import {
  missedDayBridge,
  passedMockExamBridge,
  type StreakBridgeEvent,
} from '../../domain/Streak.js'
import * as Gamification from '../../layers.js'
import { newAccount } from '../../testing/Learners.js'

const firstDay = DateTime.makeUnsafe('2026-11-11T23:00:00.000Z')
const secondDay = DateTime.makeUnsafe('2026-11-12T23:00:00.000Z')

const streak = {
  currentStreak: StreakLength.make(2),
  longestStreak: StreakLength.make(4),
  lastQualifyingDay: secondDay,
}

const answer = (userId: UserId, day: DateTime.Utc) =>
  StreakRepository.use(streakRepository =>
    streakRepository.addDailyAnswers(userId, day, DailyAnswerCount.make(3)),
  )

const storedFor = Effect.fnUntraced(function* (userId: UserId) {
  const streakRepository = yield* StreakRepository

  return {
    record: yield* streakRepository.findStreak(userId),
    qualifying: yield* streakRepository.qualifyingDays(userId),
    bridged: yield* streakRepository.bridgedDays(userId),
    bridges: yield* streakRepository.bridgeCount(userId),
  }
})

const nothing = { record: Option.none(), qualifying: [], bridged: [], bridges: 0 }

const fill = Effect.fnUntraced(function* (userId: UserId) {
  const streakRepository = yield* StreakRepository

  yield* answer(userId, secondDay)
  yield* streakRepository.markQualifyingDay(userId, secondDay, secondDay)
  yield* streakRepository.storeStreak(userId, streak)
  yield* streakRepository.storeBridgeCount(userId, BridgeCount.make(2))
  yield* streakRepository.recordBridgeEvent(userId, {
    key: 'use',
    reason: missedDayBridge,
    studyDay: firstDay,
    bridgeChange: -1,
  })
})

const filled = {
  record: Option.some(streak),
  qualifying: [secondDay],
  bridged: [firstDay],
  bridges: 2,
}

integration('the SQL streak streakRepository', shared => {
  shared.layer(onTestDatabase(Gamification.adapters))(it => {
    it.effect('adds up the answers of a day and qualifies only that day of that account', () =>
      Effect.gen(function* () {
        const streakRepository = yield* StreakRepository
        const learner = yield* newAccount
        const other = yield* newAccount

        yield* answer(learner, secondDay)
        yield* answer(learner, firstDay)
        yield* answer(other, secondDay)
        yield* streakRepository.markQualifyingDay(learner, secondDay, secondDay)

        expect(yield* streakRepository.qualifyingDays(learner)).toEqual([secondDay])

        expect(yield* answer(learner, secondDay)).toEqual({ answerCount: 6, isQualifying: true })
        expect(yield* answer(learner, firstDay)).toEqual({ answerCount: 6, isQualifying: false })
        expect(yield* answer(other, secondDay)).toEqual({ answerCount: 6, isQualifying: false })

        yield* streakRepository.markQualifyingDay(learner, firstDay, secondDay)

        expect(yield* streakRepository.qualifyingDays(learner)).toEqual([firstDay, secondDay])
      }),
    )

    it.effect('records a bridge event once and counts only missed days as bridged', () =>
      Effect.gen(function* () {
        const streakRepository = yield* StreakRepository
        const learner = yield* newAccount

        const earned: StreakBridgeEvent = {
          key: 'exam',
          reason: passedMockExamBridge,
          studyDay: secondDay,
          bridgeChange: 1,
        }

        expect(yield* streakRepository.recordBridgeEvent(learner, earned)).toBe(true)
        expect(yield* streakRepository.recordBridgeEvent(learner, earned)).toBe(false)
        expect(yield* streakRepository.bridgedDays(learner)).toEqual([])
      }),
    )

    it.effect('replaces the streak and the bridge balance of one account', () =>
      Effect.gen(function* () {
        const streakRepository = yield* StreakRepository
        const learner = yield* newAccount
        const other = yield* newAccount

        expect(yield* storedFor(learner)).toEqual(nothing)

        yield* fill(learner)
        yield* fill(other)

        const longer = { ...streak, currentStreak: StreakLength.make(3) }

        yield* streakRepository.storeStreak(learner, longer)
        yield* streakRepository.storeBridgeCount(learner, BridgeCount.make(5))

        expect(yield* storedFor(learner)).toEqual({
          ...filled,
          record: Option.some(longer),
          bridges: 5,
        })
        expect(yield* storedFor(other)).toEqual(filled)
      }),
    )

    it.effect('deletes the streak data of one account only', () =>
      Effect.gen(function* () {
        const streakRepository = yield* StreakRepository
        const leaving = yield* newAccount
        const staying = yield* newAccount

        yield* fill(leaving)
        yield* fill(staying)
        yield* streakRepository.deleteAccount(leaving)

        expect(yield* storedFor(leaving)).toEqual(nothing)
        expect(yield* answer(leaving, secondDay)).toEqual({ answerCount: 3, isQualifying: false })
        expect(yield* storedFor(staying)).toEqual(filled)
      }),
    )
  })
})
