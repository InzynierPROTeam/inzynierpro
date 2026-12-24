import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  BridgeCount,
  type DailyAnswerCount,
  type StreakLength,
} from '@inzpro/domain/modules/streak/streak'
import { Context, DateTime, Effect, Layer, Option } from 'effect'
import { studyDayOf } from '~backend/modules/learning/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import * as BridgePolicy from '../domain/BridgePolicy.js'
import type { LearningActivity } from '../domain/LearningActivity.js'
import type { StreakBridgeGrant } from '../domain/Streak.js'
import * as StreakPolicy from '../domain/StreakPolicy.js'
import { StreakRepository } from './ports/StreakRepository.js'

export class StreakProgress extends Context.Service<
  StreakProgress,
  {
    readonly advance: (
      activity: LearningActivity,
    ) => Effect.Effect<ReadonlyArray<StreakLength>, InfrastructureError>
  }
>()('backend/gamification/StreakProgress') {
  static readonly layer = Layer.effect(
    StreakProgress,
    Effect.gen(function* () {
      const streakRepository = yield* StreakRepository

      const grantBridges = Effect.fnUntraced(function* (userId: UserId, grant: StreakBridgeGrant) {
        const bridgeCount = yield* streakRepository.bridgeCount(userId)
        const granted = BridgePolicy.grantedBridges(bridgeCount, grant.bridgeCount)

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

      const spendBridgesOnGap = Effect.fnUntraced(function* (
        userId: UserId,
        studyDay: DateTime.Utc,
      ) {
        const previous = yield* streakRepository.findStreak(userId)
        const bridgeCount = yield* streakRepository.bridgeCount(userId)

        const missedDays = Option.getOrElse(
          Option.flatMap(
            Option.filter(previous, ({ lastQualifyingDay }) =>
              DateTime.isLessThan(lastQualifyingDay, studyDay),
            ),
            ({ lastQualifyingDay }) =>
              StreakPolicy.coveredMissedDays(lastQualifyingDay, studyDay, bridgeCount),
          ),
          () => [],
        )

        if (missedDays.length === 0) {
          return
        }

        for (const missedDay of missedDays) {
          yield* streakRepository.recordBridgeEvent(
            userId,
            BridgePolicy.missedDayBridgeOf(missedDay),
          )
        }

        yield* streakRepository.storeBridgeCount(
          userId,
          BridgeCount.make(bridgeCount - missedDays.length),
        )
      })

      const recordStudyDay = Effect.fnUntraced(function* (
        userId: UserId,
        answeredAt: DateTime.Utc,
        answerCount: DailyAnswerCount,
      ) {
        const studyDay = studyDayOf(answeredAt).start
        const activity = yield* streakRepository.addDailyAnswers(userId, studyDay, answerCount)

        if (activity.isQualifying || !StreakPolicy.qualifiesStudyDay(activity.answerCount)) {
          return Option.none<StreakLength>()
        }

        yield* spendBridgesOnGap(userId, studyDay)
        yield* streakRepository.markQualifyingDay(userId, studyDay, yield* DateTime.now)

        const record = StreakPolicy.streakRecordOf(
          yield* streakRepository.qualifyingDays(userId),
          yield* streakRepository.bridgedDays(userId),
        )

        if (Option.isNone(record)) {
          return Option.none<StreakLength>()
        }

        yield* streakRepository.storeStreak(userId, record.value)

        if (StreakPolicy.reachesStreakMilestone(record.value, studyDay)) {
          yield* grantBridges(userId, BridgePolicy.streakMilestoneBridgeOf(studyDay))
        }

        return Option.some(record.value.currentStreak)
      })

      const advance = Effect.fn('StreakProgress.advance')(function* ({
        userId,
        pathId,
        occurredAt,
        answers,
        completedRounds,
        finishedExam,
      }: LearningActivity) {
        for (const { part, round } of completedRounds) {
          yield* grantBridges(
            userId,
            BridgePolicy.completedRoundBridgeOf(pathId, part, round, occurredAt),
          )
        }

        if (Option.exists(finishedExam, ({ passed }) => passed)) {
          yield* grantBridges(userId, BridgePolicy.passedMockExamBridgeOf(occurredAt))
        }

        const streaks: Array<StreakLength> = []

        for (const { answeredAt, answerCount } of StreakPolicy.studyDaysOf(answers)) {
          streaks.push(...Option.toArray(yield* recordStudyDay(userId, answeredAt, answerCount)))
        }

        return streaks
      })

      return StreakProgress.of({ advance })
    }),
  )
}
