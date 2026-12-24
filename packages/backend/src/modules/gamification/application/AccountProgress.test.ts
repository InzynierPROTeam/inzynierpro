import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { BridgeCount, DailyAnswerCount, StreakLength } from '@inzpro/domain/modules/streak/streak'
import { DateTime, Effect, Layer, Option } from 'effect'
import { TestClock } from 'effect/testing'

import { AccountProgress } from './AccountProgress.js'
import { ProgressReader } from './ports/ProgressReader.js'

const badges = [
  { code: 'streak_7', earnedAt: DateTime.makeUnsafe('2026-11-01T12:00:00.000Z') },
] as const

const progress = AccountProgress.layer.pipe(
  Layer.provide(
    Layer.mock(ProgressReader, {
      learningXp: () => Effect.succeed({ total: LearningXp.make(40), badges }),
      streakState: () =>
        Effect.succeed({
          record: Option.some({
            currentStreak: StreakLength.make(3),
            longestStreak: StreakLength.make(9),
            lastQualifyingDay: DateTime.makeUnsafe('2026-11-11T23:00:00.000Z'),
          }),
          todayAnswerCount: DailyAnswerCount.make(0),
          bridgeCount: BridgeCount.make(0),
        }),
    }),
  ),
)

const current = AccountProgress.use(accountProgress =>
  accountProgress.find(UserId.make('0190a000-0000-7000-8000-000000000001')),
)

describe('AccountProgress', () => {
  it.effect('shows the XP, badges and the streak as it stands now', () =>
    Effect.gen(function* () {
      yield* TestClock.setTime(
        DateTime.toEpochMillis(DateTime.makeUnsafe('2026-11-13T12:00:00.000Z')),
      )

      expect(yield* current).toEqual({ totalXp: 40, badges, currentStreak: 3 })

      yield* TestClock.setTime(
        DateTime.toEpochMillis(DateTime.makeUnsafe('2026-11-14T12:00:00.000Z')),
      )

      expect((yield* current).currentStreak).toBe(0)
    }).pipe(Effect.provide(progress)),
  )
})
