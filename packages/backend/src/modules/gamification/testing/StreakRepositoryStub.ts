import { BridgeCount, DailyAnswerCount, StreakLength } from '@inzpro/domain/modules/streak/streak'
import { type DateTime, Effect, Layer, Option } from 'effect'

import { StreakRepository } from '../application/ports/StreakRepository.js'
import { activityTime } from './Activity.js'

export type StoredStreak = {
  readonly bridges?: number
  readonly lastQualifyingDay?: DateTime.Utc
  readonly answeredToday?: number
  readonly qualified?: boolean
  readonly qualifyingDays?: ReadonlyArray<DateTime.Utc>
}

export const streakRepositoryStub = ({
  bridges = 0,
  lastQualifyingDay,
  answeredToday = 5,
  qualified = false,
  qualifyingDays = [activityTime],
}: StoredStreak = {}) => {
  const events: Array<readonly [string, number]> = []
  const writes: Array<string> = []
  let bridgeCount = BridgeCount.make(bridges)

  const note = (write: string) =>
    Effect.sync(() => {
      writes.push(write)
    })

  const layer = Layer.mock(StreakRepository, {
    bridgeCount: () => Effect.sync(() => bridgeCount),
    storeBridgeCount: (_userId, count) =>
      Effect.sync(() => {
        bridgeCount = count
      }),
    recordBridgeEvent: (_userId, { reason, bridgeChange }) =>
      Effect.sync(() => {
        events.push([reason, bridgeChange])

        return true
      }),
    addDailyAnswers: () =>
      Effect.succeed({
        answerCount: DailyAnswerCount.make(answeredToday),
        isQualifying: qualified,
      }),
    findStreak: () =>
      Effect.succeed(
        Option.map(Option.fromUndefinedOr(lastQualifyingDay), last => ({
          currentStreak: StreakLength.make(1),
          longestStreak: StreakLength.make(1),
          lastQualifyingDay: last,
        })),
      ),
    markQualifyingDay: () => note('qualified'),
    qualifyingDays: () => Effect.succeed(qualifyingDays),
    bridgedDays: () => Effect.succeed([]),
    storeStreak: (_userId, { currentStreak }) => note(`streak ${currentStreak}`),
  })

  return { layer, events, writes, bridges: () => bridgeCount }
}
