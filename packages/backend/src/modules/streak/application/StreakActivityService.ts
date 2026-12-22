import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  BridgeCount,
  type DailyAnswerCount,
  type StreakLength,
} from '@inzpro/domain/modules/streak/streak'
import { Context, Layer, DateTime, Effect, Option } from 'effect'
import { studyDayOf } from '~api/modules/learning/domain/study-day.rules.js'

import type { StreakBridgeGrant } from '../domain/streak.model.js'
import {
  coveredMissedDays,
  grantedBridges,
  missedDayBridgeOf,
  qualifiesStudyDay,
  reachesStreakMilestone,
  streakMilestoneBridgeOf,
  streakRecordOf,
} from '../domain/streak.rules.js'
import type { StreakReadError, StreakWriteError } from './errors.js'
import { StreakReader } from './streak.reader.js'
import { StreakRepository } from './streak.repository.js'

export class StreakActivityService extends Context.Service<
  StreakActivityService,
  {
    readonly grantStreakBridges: (
      userId: UserId,
      grant: StreakBridgeGrant,
    ) => Effect.Effect<void, StreakReadError | StreakWriteError>
    readonly recordStreakAnswers: (
      userId: UserId,
      answeredAt: DateTime.Utc,
      answerCount: DailyAnswerCount,
    ) => Effect.Effect<Option.Option<StreakLength>, StreakReadError | StreakWriteError>
  }
>()('api/modules/streak/StreakActivityService') {
  static readonly layer = Layer.effect(
    StreakActivityService,
    Effect.gen(function* () {
      const streakReader = yield* StreakReader
      const streakRepository = yield* StreakRepository

      const grantStreakBridges = Effect.fn('StreakActivityService.grantStreakBridges')(function* (
        userId: UserId,
        grant: StreakBridgeGrant,
      ) {
        const bridgeCount = yield* streakReader.bridgeCount(userId)
        const granted = grantedBridges(bridgeCount, grant.bridgeCount)

        const isNew = yield* streakRepository.recordBridgeEvent(userId, {
          key: grant.key,
          reason: grant.reason,
          studyDay: grant.studyDay,
          bridgeChange: granted,
        })

        if (isNew && granted > 0) {
          yield* streakRepository.storeBridgeCount(userId, BridgeCount.make(bridgeCount + granted))
        }
      })

      const spendBridgesOnGap = Effect.fn('StreakActivityService.spendBridgesOnGap')(function* (
        userId: UserId,
        studyDay: DateTime.Utc,
      ) {
        const previous = yield* streakReader.streak(userId)
        const bridgeCount = yield* streakReader.bridgeCount(userId)

        const gap = Option.flatMap(
          Option.filter(previous, ({ lastQualifyingDay }) =>
            DateTime.isLessThan(lastQualifyingDay, studyDay),
          ),
          ({ lastQualifyingDay }) => coveredMissedDays(lastQualifyingDay, studyDay, bridgeCount),
        )

        const missedDays = Option.getOrElse(gap, () => [])

        if (missedDays.length === 0) {
          return
        }

        for (const missedDay of missedDays) {
          yield* streakRepository.recordBridgeEvent(userId, missedDayBridgeOf(missedDay))
        }

        yield* streakRepository.storeBridgeCount(
          userId,
          BridgeCount.make(bridgeCount - missedDays.length),
        )
      })

      const recordStreakAnswers = Effect.fn('StreakActivityService.recordStreakAnswers')(function* (
        userId: UserId,
        answeredAt: DateTime.Utc,
        answerCount: DailyAnswerCount,
      ) {
        if (answerCount === 0) {
          return Option.none<StreakLength>()
        }

        const studyDay = studyDayOf(answeredAt).start
        const activity = yield* streakRepository.addDailyAnswers(userId, studyDay, answerCount)

        if (activity.isQualifying || !qualifiesStudyDay(activity.answerCount)) {
          return Option.none<StreakLength>()
        }

        yield* spendBridgesOnGap(userId, studyDay)
        yield* streakRepository.markQualifyingDay(userId, studyDay)

        const record = streakRecordOf(
          yield* streakReader.qualifyingDays(userId),
          yield* streakReader.bridgedDays(userId),
        )

        if (Option.isNone(record)) {
          return Option.none<StreakLength>()
        }

        yield* streakRepository.storeStreak(userId, record.value)

        if (reachesStreakMilestone(record.value, studyDay)) {
          yield* grantStreakBridges(userId, streakMilestoneBridgeOf(studyDay))
        }

        return Option.some(record.value.currentStreak)
      })

      return StreakActivityService.of({ grantStreakBridges, recordStreakAnswers })
    }),
  )
}
