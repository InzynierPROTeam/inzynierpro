import type { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { Context, Layer, Array as Arr, DateTime, Effect, Option } from 'effect'
import { BadgeNotificationsService } from '~api/modules/notifications/application/badge-notifications.service.js'
import type { NotificationsWriteError } from '~api/modules/notifications/application/errors.js'

import {
  type GrantedBadge,
  LearningAchievement,
  type LearningRewards,
  type RewardTrigger,
} from '../domain/learning-reward.model.js'
import {
  achievementBadges,
  badgeAwardOf,
  completedRoundAwardOf,
  totalXpBadges,
} from '../domain/learning-reward.rules.js'
import {
  allTimeXpPeriod,
  type DailyXpAwardLimit,
  type XpAward,
} from '../domain/learning-xp.model.js'
import { xpPeriodsOf, xpStudyDate } from '../domain/learning-xp.rules.js'
import type { XpWriteError, XpReadError } from './errors.js'
import { XpReader } from './learning-xp.reader.js'
import { XpRepository } from './learning-xp.repository.js'

export class LearningRewardsService extends Context.Service<
  LearningRewardsService,
  {
    readonly awardXp: (
      award: XpAward,
      dailyLimit?: DailyXpAwardLimit,
    ) => Effect.Effect<LearningXp, XpWriteError>
    readonly grantLearningRewards: (
      trigger: RewardTrigger,
      achievements: ReadonlyArray<LearningAchievement>,
      badgeCodes?: ReadonlyArray<BadgeCode>,
    ) => Effect.Effect<LearningRewards, NotificationsWriteError | XpWriteError | XpReadError>
  }
>()('api/modules/learning-xp/LearningRewardsService') {
  static readonly layer = Layer.effect(
    LearningRewardsService,
    Effect.gen(function* () {
      const badgeNotificationsService = yield* BadgeNotificationsService
      const xpRepository = yield* XpRepository
      const xpReader = yield* XpReader

      const addToPeriodTotals = Effect.fn('LearningRewardsService.addToPeriodTotals')(function* (
        award: XpAward,
      ) {
        const reachedAt = yield* DateTime.now

        for (const period of xpPeriodsOf(award)) {
          yield* xpRepository.addPeriodXp(award, period, reachedAt)
        }
      })

      const awardXp = Effect.fn('LearningRewardsService.awardXp')(function* (
        award: XpAward,
        dailyLimit?: DailyXpAwardLimit,
      ) {
        if (!(yield* xpRepository.recordAward(award, xpStudyDate(award.awardedAt), dailyLimit))) {
          return LearningXp.make(0)
        }

        yield* addToPeriodTotals(award)

        return award.amount
      })

      const grantBadges = Effect.fn('LearningRewardsService.grantBadges')(function* (
        trigger: RewardTrigger,
        codes: ReadonlyArray<BadgeCode>,
      ) {
        const granted: Array<GrantedBadge> = []

        for (const code of codes) {
          const award = badgeAwardOf(trigger, code)

          if (yield* xpRepository.recordBadge(award)) {
            yield* addToPeriodTotals(award)
            yield* badgeNotificationsService.notifyBadgeEarned(
              trigger.userId,
              code,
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

      return LearningRewardsService.of({ awardXp, grantLearningRewards })
    }),
  )
}
