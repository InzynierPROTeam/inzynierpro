import { describe, expect, it } from '@effect/vitest'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { BridgeCount, DailyAnswerCount } from '@inzpro/domain/modules/streak/streak'
import { DateTime, Effect, Layer, Option } from 'effect'
import { LearningRoundNumber, studyDayOf } from '~backend/modules/learning/public.js'
import { NotificationDelivery } from '~backend/modules/notifications/public.js'

import { LearningAchievement } from '../domain/LearningActivity.js'
import { activityOf, activityTime, writtenAnswer } from '../testing/Activity.js'
import { LearningRewards } from './LearningRewards.js'
import { StreakRepository } from './ports/StreakRepository.js'
import { XpLedgerRepository } from './ports/XpLedgerRepository.js'

type Stored = {
  readonly recorded?: ReadonlyArray<string>
  readonly examLimitReached?: boolean
  readonly allTimeXp?: ReadonlyArray<number>
  readonly streak?: number
}

const rewardsOver = ({
  recorded = [],
  examLimitReached = false,
  allTimeXp = [0],
  streak = 0,
}: Stored = {}) => {
  const keys = new Set(recorded)
  const totals: Array<number> = []
  const notified: Array<string> = []
  let totalReads = 0

  const streakRepository = Layer.mock(StreakRepository, {
    bridgeCount: () => Effect.succeed(BridgeCount.make(0)),
    storeBridgeCount: () => Effect.void,
    recordBridgeEvent: () => Effect.succeed(true),
    addDailyAnswers: () =>
      Effect.succeed({
        answerCount: DailyAnswerCount.make(streak > 0 ? 5 : 1),
        isQualifying: false,
      }),
    findStreak: () => Effect.succeedNone,
    markQualifyingDay: () => Effect.void,
    qualifyingDays: () =>
      Effect.succeed(
        Array.from({ length: streak }, (_, index) =>
          DateTime.subtract(studyDayOf(activityTime).start, { days: index }),
        ),
      ),
    bridgedDays: () => Effect.succeed([]),
    storeStreak: () => Effect.void,
  })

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
      Effect.sync(() => {
        const total = allTimeXp[Math.min(totalReads++, allTimeXp.length - 1)]!

        return Option.some({ total: LearningXp.make(total), reachedAt: activityTime })
      }),
  })

  const layer = LearningRewards.layer.pipe(
    Layer.provide([
      ledger,
      streakRepository,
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

  it.effect('earns and adds up the XP of a finished exam until the daily limit refuses it', () =>
    Effect.gen(function* () {
      const earned = (examLimitReached: boolean) => {
        const { layer, totals } = rewardsOver({ examLimitReached })

        return record(examFinished).pipe(
          Effect.map(({ earnedXp }) => ({ earnedXp, totals })),
          Effect.provide(layer),
        )
      }

      expect(yield* earned(false)).toEqual({ earnedXp: 10, totals: [10] })
      expect(yield* earned(true)).toEqual({ earnedXp: 0, totals: [] })
    }),
  )

  it.effect('grants each new badge once with a notification, total XP badges included', () => {
    const { layer, notified } = rewardsOver({
      recorded: ['badge:xp_500'],
      allTimeXp: [1200],
      streak: 7,
    })

    return Effect.gen(function* () {
      const { rewards } = yield* record(
        activityOf({
          answers: [writtenAnswer(1)],
          achievements: [LearningAchievement.CompletedTopic()],
        }),
      )

      const codes = rewards.badges.map(({ code }) => code)

      expect(codes).toEqual(['streak_7', 'first_completed_topic', 'xp_1000'])
      expect(notified).toEqual(codes)
    }).pipe(Effect.provide(layer))
  })

  it.effect('grants the badge of a total that the badges themselves pushed it to', () => {
    const { layer } = rewardsOver({ allTimeXp: [600, 1200] })

    return Effect.gen(function* () {
      const { rewards } = yield* record(activityOf())

      expect(rewards.badges.map(({ code }) => code)).toEqual(['xp_500', 'xp_1000'])
    }).pipe(Effect.provide(layer))
  })
})
