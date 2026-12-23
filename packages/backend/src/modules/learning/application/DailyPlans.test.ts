import { describe, expect, layer } from '@effect/vitest'
import {
  dailyCountPlanPreference,
  DailyPlanSettingsVersion,
  DailyQuestionCount,
  defaultDailyPlanSettingsVersion,
  defaultPlanPreference,
  examPassedDailyPlan,
  noMaterialDailyPlan,
  plannedDailyPlan,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Layer, Option, Ref } from 'effect'

import type { DailyPlanSettingsChange } from '../domain/DailyPlan.js'
import { StaleDailyPlanSettings } from '../domain/DailyPlanErrors.js'
import { LearningRoundNumber } from '../domain/LearningRound.js'
import * as DailyPlanFixtures from '../testing/DailyPlanFixtures.js'
import * as InMemoryDailyPlanRepository from '../testing/InMemoryDailyPlanRepository.js'
import { DailyPlans } from './DailyPlans.js'
import { type DailyPlanKey, DailyPlanRepository } from './ports/DailyPlanRepository.js'

const progressOf = (covered: number, questionCount = 40) => ({
  round: LearningRoundNumber.make(1),
  questionCount: QuestionCount.make(questionCount),
  coveredQuestionCount: QuestionCount.make(covered),
})

const examAt = DailyPlanFixtures.day(17)

const todayOf = (learner: DailyPlanKey, covered = 0) => ({
  ...learner,
  examAt,
  now: DailyPlanFixtures.now,
  progress: progressOf(covered),
})

const perDay = (count: number, expectedVersion: number): DailyPlanSettingsChange => ({
  preference: {
    mode: dailyCountPlanPreference,
    dailyQuestionCount: DailyQuestionCount.make(count),
  },
  expectedVersion: DailyPlanSettingsVersion.make(expectedVersion),
})

const answer = (learner: DailyPlanKey, covered: number, questionCount = 40) =>
  DailyPlans.use(dailyPlans =>
    dailyPlans.recordAnswer({
      ...learner,
      now: DailyPlanFixtures.now,
      coverage: {
        before: progressOf(covered - 1, questionCount),
        after: progressOf(covered, questionCount),
      },
    }),
  )

const learners = Ref.makeUnsafe(0)

const newKey = Ref.updateAndGet(learners, count => count + 1).pipe(
  Effect.map(count => ({
    ...DailyPlanFixtures.key,
    userId: UserId.make(`0190a000-0000-7000-8000-${String(count).padStart(12, '0')}`),
  })),
)

describe('DailyPlans', () => {
  layer(DailyPlans.layer.pipe(Layer.provideMerge(InMemoryDailyPlanRepository.layer)))(it => {
    it.effect('keeps the plan of the day once it is frozen', () =>
      Effect.gen(function* () {
        const dailyPlans = yield* DailyPlans
        const learner = yield* newKey

        yield* dailyPlans.open(todayOf(learner))

        expect(yield* dailyPlans.open(todayOf(learner, 30))).toMatchObject({
          status: plannedDailyPlan,
          targetQuestionCount: 4,
          completedQuestionCount: 0,
        })
      }),
    )

    it.effect('stores nothing for a path without material', () =>
      Effect.gen(function* () {
        const dailyPlans = yield* DailyPlans
        const dailyPlanRepository = yield* DailyPlanRepository
        const learner = yield* newKey
        const empty = { ...todayOf(learner), progress: progressOf(0, 0) }

        expect(yield* dailyPlans.open(empty)).toMatchObject({ status: noMaterialDailyPlan })
        expect(yield* dailyPlanRepository.findPlan(learner, DailyPlanFixtures.day(0))).toEqual(
          Option.none(),
        )
      }),
    )

    it.effect('reports the first answer that reaches the target', () =>
      Effect.gen(function* () {
        const dailyPlans = yield* DailyPlans
        const learner = yield* newKey

        yield* dailyPlans.freeze(todayOf(learner))

        expect(yield* Effect.forEach([1, 2, 3, 4], covered => answer(learner, covered))).toEqual([
          false,
          false,
          false,
          true,
        ])
      }),
    )

    it.effect('ignores an answer that covers nothing new', () =>
      Effect.gen(function* () {
        const dailyPlans = yield* DailyPlans
        const learner = yield* newKey
        const same = progressOf(1)

        yield* dailyPlans.freeze(todayOf(learner))

        expect(
          yield* dailyPlans.recordAnswer({
            ...learner,
            now: DailyPlanFixtures.now,
            coverage: { before: same, after: same },
          }),
        ).toBe(false)
        expect(yield* dailyPlans.open(todayOf(learner))).toMatchObject({
          completedQuestionCount: 0,
        })
      }),
    )

    it.effect('reports a plan lowered below what was already done', () =>
      Effect.gen(function* () {
        const dailyPlans = yield* DailyPlans
        const learner = yield* newKey

        yield* dailyPlans.freeze(todayOf(learner))
        yield* Effect.forEach([1, 2, 3], covered => answer(learner, covered))
        yield* dailyPlans.changeSettings({
          ...learner,
          examAt,
          now: DailyPlanFixtures.now,
          change: perDay(2, 1),
        })

        expect(yield* answer(learner, 4)).toBe(true)
      }),
    )

    it.effect('reports a round closed before the target', () =>
      Effect.gen(function* () {
        const dailyPlans = yield* DailyPlans
        const learner = yield* newKey

        yield* dailyPlans.freeze(todayOf(learner))

        expect(yield* answer(learner, 2, 2)).toBe(true)
      }),
    )

    it.effect('replans today and keeps what was done', () =>
      Effect.gen(function* () {
        const dailyPlans = yield* DailyPlans
        const learner = yield* newKey

        yield* dailyPlans.freeze(todayOf(learner))
        yield* answer(learner, 1)
        yield* dailyPlans.changeSettings({
          ...learner,
          examAt,
          now: DailyPlanFixtures.now,
          change: perDay(10, 1),
        })

        expect(yield* dailyPlans.open(todayOf(learner, 1))).toMatchObject({
          targetQuestionCount: 10,
          completedQuestionCount: 1,
          settings: { version: 2 },
        })
      }),
    )

    it.effect('refuses a change made against an older version', () =>
      Effect.gen(function* () {
        const dailyPlans = yield* DailyPlans
        const learner = yield* newKey

        const change = (count: number) =>
          dailyPlans.changeSettings({
            ...learner,
            examAt,
            now: DailyPlanFixtures.now,
            change: perDay(count, 1),
          })

        yield* change(10)
        yield* change(10)

        expect(yield* Effect.flip(change(12))).toBeInstanceOf(StaleDailyPlanSettings)
      }),
    )

    it.effect('stores a change made after the exam day and leaves the plan of the day', () =>
      Effect.gen(function* () {
        const dailyPlans = yield* DailyPlans
        const dailyPlanRepository = yield* DailyPlanRepository
        const learner = yield* newKey
        const passed = { ...learner, examAt: DailyPlanFixtures.day(-1), now: DailyPlanFixtures.now }
        const storedPlan = dailyPlanRepository.findPlan(learner, DailyPlanFixtures.day(0))

        yield* dailyPlans.changeSettings({
          ...learner,
          examAt,
          now: DailyPlanFixtures.now,
          change: perDay(10, 1),
        })
        yield* dailyPlans.freeze(todayOf(learner))
        const before = yield* storedPlan
        yield* dailyPlans.changeSettings({
          ...passed,
          change: {
            preference: { mode: defaultPlanPreference },
            expectedVersion: DailyPlanSettingsVersion.make(2),
          },
        })

        expect(before).toMatchObject(Option.some({ targetQuestionCount: 10, settingsVersion: 2 }))
        expect(yield* storedPlan).toEqual(before)
        expect(yield* dailyPlans.open({ ...passed, progress: progressOf(0) })).toMatchObject({
          status: examPassedDailyPlan,
          settings: { version: 3 },
        })
      }),
    )

    it.effect('forgets the plan and the settings of a reset path', () =>
      Effect.gen(function* () {
        const dailyPlans = yield* DailyPlans
        const learner = yield* newKey

        yield* dailyPlans.changeSettings({
          ...learner,
          examAt,
          now: DailyPlanFixtures.now,
          change: perDay(10, 1),
        })
        yield* dailyPlans.freeze(todayOf(learner))
        yield* dailyPlans.reset(learner)

        expect(yield* dailyPlans.open(todayOf(learner))).toMatchObject({
          targetQuestionCount: 4,
          settings: { version: defaultDailyPlanSettingsVersion },
        })
      }),
    )
  })
})
