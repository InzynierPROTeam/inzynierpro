import type { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { badgeEarnedNotification } from '@inzpro/domain/modules/notifications/notification'
import { Context, Layer, Array as Arr, DateTime, Effect, Option } from 'effect'
import { NotificationDelivery } from '~backend/modules/notifications/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  type GrantedBadge,
  LearningAchievement,
  type LearningRewards,
  type RewardTrigger,
} from '../domain/LearningRewardModel.js'
import {
  achievementBadges,
  badgeAwardOf,
  completedRoundAwardOf,
  totalXpBadges,
} from '../domain/LearningRewardRules.js'
import { allTimeXpPeriod, type DailyXpAwardLimit, type XpAward } from '../domain/LearningXpModel.js'
import { xpPeriodTotalsOf, xpStudyDate } from '../domain/LearningXpRules.js'
import { XpReader } from './LearningXpReader.js'
import { XpRepository } from './LearningXpRepository.js'

export class LearningRewardsService extends Context.Service<
  LearningRewardsService,
  {
    readonly awardXp: (
      award: XpAward,
      dailyLimit?: DailyXpAwardLimit,
    ) => Effect.Effect<LearningXp, InfrastructureError>
    readonly awardXpBatch: (
      userId: XpAward['userId'],
      awards: ReadonlyArray<Omit<XpAward, 'userId'>>,
    ) => Effect.Effect<LearningXp, InfrastructureError>
    readonly grantLearningRewards: (
      trigger: RewardTrigger,
      achievements: ReadonlyArray<LearningAchievement>,
      badgeCodes?: ReadonlyArray<BadgeCode>,
    ) => Effect.Effect<LearningRewards, InfrastructureError>
  }
>()('api/modules/learning-xp/LearningRewardsService') {
  static readonly layer = Layer.effect(
    LearningRewardsService,
    Effect.gen(function* () {
      const notificationDelivery = yield* NotificationDelivery
      const xpRepository = yield* XpRepository
      const xpReader = yield* XpReader

      const addToPeriodTotals = Effect.fn('LearningRewardsService.addToPeriodTotals')(function* (
        userId: XpAward['userId'],
        awards: ReadonlyArray<XpAward>,
      ) {
        const totals = xpPeriodTotalsOf(awards)

        if (Arr.isReadonlyArrayNonEmpty(totals)) {
          yield* xpRepository.addPeriodXp(userId, totals, yield* DateTime.now)
        }
      })

      const awardXp = Effect.fn('LearningRewardsService.awardXp')(function* (
        award: XpAward,
        dailyLimit?: DailyXpAwardLimit,
      ) {
        if (!(yield* xpRepository.recordAward(award, xpStudyDate(award.awardedAt), dailyLimit))) {
          return LearningXp.make(0)
        }

        yield* addToPeriodTotals(award.userId, [award])

        return award.amount
      })

      const awardXpBatch = Effect.fn('LearningRewardsService.awardXpBatch')(function* (
        userId: XpAward['userId'],
        awards: ReadonlyArray<Omit<XpAward, 'userId'>>,
      ) {
        if (!Arr.isReadonlyArrayNonEmpty(awards)) {
          return LearningXp.make(0)
        }

        const recorded = yield* xpRepository.recordAwards(
          Arr.map(awards, award => ({ ...award, userId })),
        )

        yield* addToPeriodTotals(userId, recorded)

        return LearningXp.make(recorded.reduce((total, { amount }) => total + amount, 0))
      })

      const grantBadges = Effect.fn('LearningRewardsService.grantBadges')(function* (
        trigger: RewardTrigger,
        codes: ReadonlyArray<BadgeCode>,
      ) {
        const granted: Array<GrantedBadge> = []

        for (const code of codes) {
          const award = badgeAwardOf(trigger, code)

          if (yield* xpRepository.recordBadge(award)) {
            yield* addToPeriodTotals(award.userId, [award])
            yield* notificationDelivery.deliver(
              [trigger.userId],
              { kind: badgeEarnedNotification, badgeCode: code },
              award.awardedAt,
            )
            granted.push({ code, xp: award.amount })
          }
        }

        return granted
      })

      const grantTotalXpBadges = Effect.fn('LearningRewardsService.grantTotalXpBadges')(function* (
        trigger: RewardTrigger,
      ) {
        const granted: Array<GrantedBadge> = []
        let grantedMore = true

        while (grantedMore) {
          const total = yield* xpReader.periodTotal(trigger.userId, allTimeXpPeriod)

          const reached = yield* grantBadges(
            trigger,
            Option.match(total, {
              onNone: () => [],
              onSome: reached => totalXpBadges(reached.total),
            }),
          )

          granted.push(...reached)
          grantedMore = reached.length > 0
        }

        return granted
      })

      const grantLearningRewards = Effect.fn('LearningRewardsService.grantLearningRewards')(
        function* (
          trigger: RewardTrigger,
          achievements: ReadonlyArray<LearningAchievement>,
          badgeCodes: ReadonlyArray<BadgeCode> = [],
        ) {
          const completedRound = Arr.findFirst(
            achievements,
            LearningAchievement.$is('CompletedRound'),
          )

          let roundReward: LearningRewards['roundReward'] = Option.none()

          if (Option.isSome(completedRound)) {
            const { part, round } = completedRound.value
            const awarded = yield* awardXp(completedRoundAwardOf(trigger, part, round))
            roundReward = awarded > 0 ? Option.some({ part, xp: awarded }) : Option.none()
          }

          const badges = yield* grantBadges(trigger, [
            ...achievements.flatMap(achievementBadges),
            ...badgeCodes,
          ])

          const rewards: LearningRewards = {
            roundReward,
            badges: [...badges, ...(yield* grantTotalXpBadges(trigger))],
          }

          return rewards
        },
      )

      return LearningRewardsService.of({ awardXp, awardXpBatch, grantLearningRewards })
    }),
  )
}
