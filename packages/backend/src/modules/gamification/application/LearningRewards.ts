import type { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { completedRoundXpReason } from '@inzpro/domain/modules/learning-xp/xp-reason'
import { badgeEarnedNotification } from '@inzpro/domain/modules/notifications/notification'
import { Array as Arr, Context, DateTime, Effect, Layer, Option } from 'effect'
import { studyDayOf } from '~backend/modules/learning/public.js'
import { NotificationDelivery } from '~backend/modules/notifications/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import * as BadgePolicy from '../domain/BadgePolicy.js'
import type { LearningActivity } from '../domain/LearningActivity.js'
import type { ActivityReward, GrantedBadge } from '../domain/Reward.js'
import { allTimeXpPeriod, type XpAward } from '../domain/XpAward.js'
import * as XpAwardPolicy from '../domain/XpAwardPolicy.js'
import * as XpPeriodPolicy from '../domain/XpPeriodPolicy.js'
import { XpLedgerRepository } from './ports/XpLedgerRepository.js'
import * as StreakProgress from './StreakProgress.js'

const xpOf = (awards: ReadonlyArray<XpAward>) =>
  LearningXp.make(awards.reduce((total, { amount }) => total + amount, 0))

export class LearningRewards extends Context.Service<
  LearningRewards,
  {
    readonly record: (
      activity: LearningActivity,
    ) => Effect.Effect<ActivityReward, InfrastructureError>
  }
>()('backend/gamification/LearningRewards') {
  static readonly layer = Layer.effect(
    LearningRewards,
    Effect.gen(function* () {
      const notificationDelivery = yield* NotificationDelivery
      const xpLedgerRepository = yield* XpLedgerRepository
      const advanceStreak = yield* StreakProgress.makeAdvance

      const addToTotals = Effect.fnUntraced(function* (
        userId: XpAward['userId'],
        awards: ReadonlyArray<XpAward>,
        reachedAt: DateTime.Utc,
      ) {
        const totals = XpPeriodPolicy.xpPeriodTotalsOf(awards)

        if (Arr.isReadonlyArrayNonEmpty(totals)) {
          yield* xpLedgerRepository.addPeriodXp(userId, totals, reachedAt)
        }
      })

      const grantStudyXp = Effect.fnUntraced(function* (
        activity: LearningActivity,
        recordedAt: DateTime.Utc,
      ) {
        const awards = [
          ...XpAwardPolicy.answerAwards(activity),
          ...activity.completedRounds
            .slice(0, 1)
            .map(round => XpAwardPolicy.completedRoundAward(activity, round)),
        ]

        const recorded = Arr.isReadonlyArrayNonEmpty(awards)
          ? [...(yield* xpLedgerRepository.recordAwards(awards, recordedAt))]
          : []

        if (Option.isSome(activity.finishedExam)) {
          const award = XpAwardPolicy.finishedExamAward(activity, activity.finishedExam.value)

          const isRecorded = yield* xpLedgerRepository.recordLimitedAward(
            award,
            {
              studyDay: studyDayOf(award.awardedAt).start,
              awards: XpAwardPolicy.finishedExamDailyLimit,
            },
            recordedAt,
          )

          if (isRecorded) {
            recorded.push(award)
          }
        }

        yield* addToTotals(activity.userId, recorded, recordedAt)

        const isRoundAward = (award: XpAward) => award.reason === completedRoundXpReason

        return {
          earnedXp: xpOf(recorded.filter(award => !isRoundAward(award))),
          roundReward: Option.flatMap(Arr.findFirst(recorded, isRoundAward), round =>
            Option.map(Arr.head(activity.completedRounds), ({ part }) => ({
              part,
              xp: round.amount,
            })),
          ),
        }
      })

      const grantBadges = Effect.fnUntraced(function* (
        activity: LearningActivity,
        codes: ReadonlyArray<BadgeCode>,
        recordedAt: DateTime.Utc,
      ) {
        const awards = codes.map(code => XpAwardPolicy.badgeAward(activity, code))

        if (!Arr.isReadonlyArrayNonEmpty(awards)) {
          return []
        }

        const recorded = yield* xpLedgerRepository.recordAwards(awards, recordedAt)

        yield* addToTotals(activity.userId, recorded, recordedAt)

        for (const { badgeCode, awardedAt } of recorded) {
          yield* notificationDelivery.deliver(
            [activity.userId],
            { kind: badgeEarnedNotification, badgeCode },
            awardedAt,
          )
        }

        return recorded.map(({ badgeCode, amount }) => ({ code: badgeCode, xp: amount }))
      })

      const grantTotalXpBadges = Effect.fnUntraced(function* (
        activity: LearningActivity,
        recordedAt: DateTime.Utc,
      ) {
        const granted: Array<GrantedBadge> = []
        let grantedMore = true

        while (grantedMore) {
          const total = yield* xpLedgerRepository.periodTotal(activity.userId, allTimeXpPeriod)

          const reached = yield* grantBadges(
            activity,
            Option.match(total, {
              onNone: () => [],
              onSome: ({ total }) => BadgePolicy.totalXpBadges(total),
            }),
            recordedAt,
          )

          granted.push(...reached)
          grantedMore = reached.length > 0
        }

        return granted
      })

      return LearningRewards.of({
        record: Effect.fn('Gamification.LearningRewards.record')(function* (activity) {
          const recordedAt = yield* DateTime.now
          const { earnedXp, roundReward } = yield* grantStudyXp(activity, recordedAt)

          const streaks = yield* advanceStreak(activity)

          const badges = yield* grantBadges(
            activity,
            BadgePolicy.activityBadges(activity, streaks),
            recordedAt,
          )

          return {
            earnedXp,
            rewards: {
              roundReward,
              badges: [...badges, ...(yield* grantTotalXpBadges(activity, recordedAt))],
            },
          }
        }),
      })
    }),
  )
}
