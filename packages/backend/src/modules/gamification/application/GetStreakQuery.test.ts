import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { BridgeCount, DailyAnswerCount } from '@inzpro/domain/modules/streak/streak'
import { DateTime, Effect, Layer, Option } from 'effect'
import { TestClock } from 'effect/testing'

import * as GetStreakQuery from './GetStreakQuery.js'
import { ProgressReader } from './ports/ProgressReader.js'

describe('GetStreakQuery', () => {
  it.effect('reads the answers of the Warsaw day that is running', () => {
    const days: Array<string> = []

    return Effect.gen(function* () {
      yield* TestClock.setTime(
        DateTime.toEpochMillis(DateTime.makeUnsafe('2026-11-13T23:30:00.000Z')),
      )

      const streak = yield* GetStreakQuery.execute(
        UserId.make('0190a000-0000-7000-8000-000000000001'),
      )

      expect(streak).toMatchObject({ todayAnswerCount: 2, currentStreak: 0 })
      expect(days).toEqual(['2026-11-13T23:00:00.000Z'])
    }).pipe(
      Effect.provide(
        Layer.mock(ProgressReader, {
          streakState: (_userId, today) =>
            Effect.sync(() => {
              days.push(DateTime.formatIso(today))

              return {
                record: Option.none(),
                todayAnswerCount: DailyAnswerCount.make(2),
                bridgeCount: BridgeCount.make(0),
              }
            }),
        }),
      ),
    )
  })
})
