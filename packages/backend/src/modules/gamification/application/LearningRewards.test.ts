import { describe, expect, it } from '@effect/vitest'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { StreakLength } from '@inzpro/domain/modules/streak/streak'
import { Effect, Layer, Option } from 'effect'
import { LearningRoundNumber } from '~backend/modules/learning/public.js'
import { NotificationDelivery } from '~backend/modules/notifications/public.js'

import { LearningAchievement } from '../domain/LearningActivity.js'
import { activityOf, activityTime, writtenAnswer } from '../testing/Activity.js'
import { LearningRewards } from './LearningRewards.js'
import { XpLedgerRepository } from './ports/XpLedgerRepository.js'
import { StreakProgress } from './StreakProgress.js'

type Stored = {
  readonly recorded?: ReadonlyArray<string>
  readonly examLimitReached?: boolean
  readonly allTimeXp?: number
  readonly streaks?: ReadonlyArray<number>
}

const rewardsOver = ({
  recorded = [],
  examLimitReached = false,
  allTimeXp = 0,
  streaks = [],
}: Stored = {}) => {
  const keys = new Set(recorded)
  const totals: Array<number> = []
  const notified: Array<string> = []

  const ledger = Layer.mock(XpLedgerRepository, {
    recordAwards: awards =>
      Effect.sync(() => {
        const added = awards.filter(({ awardKey }) => !keys.has(awardKey))
        added.forEach(({ awardKey }) => keys.add(awardKey))

        return added
      }),
    recordLimitedAward: () => Effect.succeed(!examLimitReached),
    addPeriodXp: (_userId, amounts) =>
      Effect.sync(() => {
        totals.push(amounts.find(({ kind }) => kind === 'all_time')!.total)
      }),
    periodTotal: () =>
      Effect.succeedSome({ total: LearningXp.make(allTimeXp), reachedAt: activityTime }),
  })

  const layer = LearningRewards.layer.pipe(
    Layer.provide([
      ledger,
      Layer.mock(StreakProgress, {
        advance: () => Effect.succeed(streaks.map(length => StreakLength.make(length))),
      }),
      Layer.mock(NotificationDelivery, {
        deliver: (_recipients, content) =>
          Effect.sync(() => {
            notified.push(content.kind === 'badge_earned' ? content.badgeCode : content.kind)
          }),
      }),
    ]),
  )

  return { layer, totals, notified }
}

const roundCompleted = activityOf({
  answers: [writtenAnswer(1), writtenAnswer(2)],
  completedRounds: [
    { part: 'written', round: LearningRoundNumber.make(1) },
    { part: 'written', round: LearningRoundNumber.make(2) },
  ],
})

const examFinished = activityOf({
  finishedExam: Option.some({
    attemptId: MockExamAttemptId.make('0190a000-0000-7000-8000-000000000004'),
    passed: false,
  }),
})

const record = (activity: typeof roundCompleted) =>
  LearningRewards.use(learningRewards => learningRewards.record(activity))

describe('LearningRewards', () => {
  it.effect('reports the XP of the answers apart from the reward of the first round', () => {
    const { layer, totals } = rewardsOver()

    return Effect.gen(function* () {
      expect(yield* record(roundCompleted)).toMatchObject({
        earnedXp: 6,
        rewards: { roundReward: Option.some({ part: 'written', xp: 1000 }) },
      })
      expect(totals[0]).toBe(1006)
    }).pipe(Effect.provide(layer))
  })

  it.effect('earns nothing and adds nothing for awards already recorded', () => {
    const { layer, totals, notified } = rewardsOver()

    return Effect.gen(function* () {
      yield* record(roundCompleted)

      const [added, delivered] = [totals.length, notified.length]

      expect(yield* record(roundCompleted)).toEqual({
        earnedXp: 0,
        rewards: { roundReward: Option.none(), badges: [] },
      })
      expect([totals.length, notified.length]).toEqual([added, delivered])
    }).pipe(Effect.provide(layer))
  })

  it.effect('earns the XP of a finished exam until the daily limit refuses it', () =>
    Effect.gen(function* () {
      const earned = (examLimitReached: boolean) =>
        record(examFinished).pipe(
          Effect.map(({ earnedXp }) => earnedXp),
          Effect.provide(rewardsOver({ examLimitReached }).layer),
        )

      expect(yield* earned(false)).toBe(10)
      expect(yield* earned(true)).toBe(0)
    }),
  )

  it.effect('grants each new badge once with a notification, total XP badges included', () => {
    const { layer, notified } = rewardsOver({
      recorded: ['badge:xp_500'],
      allTimeXp: 1200,
      streaks: [7],
    })

    return Effect.gen(function* () {
      const { rewards } = yield* record(
        activityOf({ achievements: [LearningAchievement.CompletedTopic()] }),
      )

      const codes = rewards.badges.map(({ code }) => code)

      expect(codes).toEqual(['streak_7', 'first_completed_topic', 'xp_1000'])
      expect(notified).toEqual(codes)
    }).pipe(Effect.provide(layer))
  })
})
