import { BridgeCount, DailyAnswerCount, StreakLength } from '@inzpro/domain/modules/streak/streak'
import { expect, test } from 'vitest'

import { isStreakSettledToday } from './utils'

const streakWith = (todayQualifies: boolean) => ({
  currentStreak: StreakLength.make(4),
  longestStreak: StreakLength.make(4),
  todayAnswerCount: DailyAnswerCount.make(todayQualifies ? 3 : 1),
  dailyAnswerThreshold: DailyAnswerCount.make(3),
  todayQualifies,
  bridgeCount: BridgeCount.make(0),
  bridgeLimit: BridgeCount.make(2),
  pendingBridgeCount: BridgeCount.make(0),
})

test('a streak fetched after today qualified stays settled for the rest of the Warsaw day', () => {
  expect(
    isStreakSettledToday(streakWith(true), '2026-12-08T08:00:00.000Z', '2026-12-08T22:59:00.000Z'),
  ).toBe(true)
})

test('a streak whose today has not qualified yet still changes with answers', () => {
  expect(
    isStreakSettledToday(streakWith(false), '2026-12-08T08:00:00.000Z', '2026-12-08T09:00:00.000Z'),
  ).toBe(false)
})

test('a streak that qualified before Warsaw midnight changes again on the next day', () => {
  expect(
    isStreakSettledToday(streakWith(true), '2026-12-08T22:50:00.000Z', '2026-12-08T23:05:00.000Z'),
  ).toBe(false)
})
