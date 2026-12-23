import { expect, type Vitest } from '@effect/vitest'
import {
  DailyPlanSettingsVersion,
  defaultPlanPreference,
  targetDatePlanPreference,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { DateTime, Effect, Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { type DailyPlanKey, DailyPlanRepository } from '../application/ports/DailyPlanRepository.js'
import type { DailyPlanSettings } from '../domain/DailyPlan.js'
import { LearningRoundNumber } from '../domain/LearningRound.js'
import * as DailyPlanFixtures from './DailyPlanFixtures.js'

const started = { completedQuestionCount: 0, roundCompletedAt: Option.none() }

export const dailyPlanRepositoryContract = <E, R>(
  it: Vitest.MethodsNonLive<R | DailyPlanRepository>,
  newKey: Effect.Effect<DailyPlanKey, E, R | DailyPlanRepository>,
) => {
  const planned = Effect.gen(function* () {
    const dailyPlanRepository = yield* DailyPlanRepository
    const key = yield* newKey

    yield* dailyPlanRepository.createPlan(key, DailyPlanFixtures.planOn(0))

    return key
  })

  it.effect('keeps the first plan of a study day', () =>
    Effect.gen(function* () {
      const dailyPlanRepository = yield* DailyPlanRepository
      const key = yield* planned

      yield* dailyPlanRepository.createPlan(
        key,
        DailyPlanFixtures.planOn(0, { targetQuestionCount: QuestionCount.make(9) }),
      )

      expect(yield* dailyPlanRepository.findPlan(key, DailyPlanFixtures.day(0))).toEqual(
        Option.some({ ...DailyPlanFixtures.planOn(0), ...started }),
      )
      expect(yield* dailyPlanRepository.findPlan(key, DailyPlanFixtures.day(1))).toEqual(
        Option.none(),
      )
    }),
  )

  it.effect('keeps the plans of the two exam parts and of two learners apart', () =>
    Effect.gen(function* () {
      const dailyPlanRepository = yield* DailyPlanRepository
      const key = yield* planned
      const stranger = yield* newKey
      const oral: DailyPlanKey = { ...key, part: oralExamAccess }

      for (const other of [oral, stranger]) {
        expect(yield* dailyPlanRepository.findPlan(other, DailyPlanFixtures.day(0))).toEqual(
          Option.none(),
        )
        expect(yield* dailyPlanRepository.countAnswer(other, DailyPlanFixtures.day(0))).toEqual(
          Option.none(),
        )
      }
    }),
  )

  it.effect('finds the earliest plan of the same round and settings version', () =>
    Effect.gen(function* () {
      const dailyPlanRepository = yield* DailyPlanRepository
      const key = yield* newKey
      const round = LearningRoundNumber.make(2)
      const settingsVersion = DailyPlanSettingsVersion.make(2)

      yield* dailyPlanRepository.createPlan(
        key,
        DailyPlanFixtures.planOn(0, { round: LearningRoundNumber.make(1) }),
      )
      yield* dailyPlanRepository.createPlan(
        key,
        DailyPlanFixtures.planOn(3, { round, settingsVersion }),
      )
      yield* dailyPlanRepository.createPlan(key, DailyPlanFixtures.planOn(1, { round }))
      yield* dailyPlanRepository.createPlan(
        key,
        DailyPlanFixtures.planOn(2, { round, settingsVersion }),
      )

      expect(
        yield* dailyPlanRepository.findFirstPlanOfPace(key, round, settingsVersion),
      ).toMatchObject(Option.some({ studyDay: DailyPlanFixtures.day(2) }))
    }),
  )

  it.effect('finds the first plan of a pace within one exam part', () =>
    Effect.gen(function* () {
      const dailyPlanRepository = yield* DailyPlanRepository
      const key = yield* newKey
      const oral: DailyPlanKey = { ...key, part: oralExamAccess }
      const plan = DailyPlanFixtures.planOn(1)

      yield* dailyPlanRepository.createPlan(oral, DailyPlanFixtures.planOn(0))
      yield* dailyPlanRepository.createPlan(key, plan)

      expect(
        yield* dailyPlanRepository.findFirstPlanOfPace(key, plan.round, plan.settingsVersion),
      ).toMatchObject(Option.some({ studyDay: DailyPlanFixtures.day(1) }))
      expect(
        yield* dailyPlanRepository.findFirstPlanOfPace(oral, plan.round, plan.settingsVersion),
      ).toMatchObject(Option.some({ studyDay: DailyPlanFixtures.day(0) }))
    }),
  )

  it.effect('refuses a plan that targets a date before its study day', () =>
    Effect.gen(function* () {
      const dailyPlanRepository = yield* DailyPlanRepository
      const key = yield* planned
      const early = { targetDate: DailyPlanFixtures.day(-1) }

      for (const refused of [
        dailyPlanRepository.createPlan(key, DailyPlanFixtures.planOn(1, early)),
        dailyPlanRepository.replan(key, DailyPlanFixtures.planOn(0, early)),
      ]) {
        expect(yield* Effect.flip(refused)).toBeInstanceOf(InfrastructureError)
      }

      expect(yield* dailyPlanRepository.findPlan(key, DailyPlanFixtures.day(0))).toEqual(
        Option.some({ ...DailyPlanFixtures.planOn(0), ...started }),
      )
    }),
  )

  it.effect('refuses a settings version it holds and the version of the defaults', () =>
    Effect.gen(function* () {
      const dailyPlanRepository = yield* DailyPlanRepository
      const key = yield* newKey

      yield* dailyPlanRepository.addSettings(key, DailyPlanFixtures.fixedCount(2, 5))

      for (const version of [2, 1]) {
        expect(
          yield* Effect.flip(
            dailyPlanRepository.addSettings(key, DailyPlanFixtures.fixedCount(version, 6)),
          ),
        ).toBeInstanceOf(InfrastructureError)
      }

      expect(yield* dailyPlanRepository.findSettings(key)).toEqual(
        Option.some(DailyPlanFixtures.fixedCount(2, 5)),
      )
    }),
  )

  it.effect('counts answers one by one', () =>
    Effect.gen(function* () {
      const dailyPlanRepository = yield* DailyPlanRepository
      const key = yield* planned

      yield* dailyPlanRepository.countAnswer(key, DailyPlanFixtures.day(0))

      expect(yield* dailyPlanRepository.countAnswer(key, DailyPlanFixtures.day(0))).toMatchObject(
        Option.some({ completedQuestionCount: 2 }),
      )
    }),
  )

  it.effect('completes the round of a day once', () =>
    Effect.gen(function* () {
      const dailyPlanRepository = yield* DailyPlanRepository
      const key = yield* planned

      expect(
        yield* dailyPlanRepository.completeRound(
          key,
          DailyPlanFixtures.day(0),
          DailyPlanFixtures.now,
        ),
      ).toMatchObject(Option.some({ roundCompletedAt: Option.some(DailyPlanFixtures.now) }))
      expect(
        yield* dailyPlanRepository.completeRound(
          key,
          DailyPlanFixtures.day(0),
          DateTime.add(DailyPlanFixtures.now, { minutes: 1 }),
        ),
      ).toEqual(Option.none())
      expect(yield* dailyPlanRepository.findPlan(key, DailyPlanFixtures.day(0))).toMatchObject(
        Option.some({ roundCompletedAt: Option.some(DailyPlanFixtures.now) }),
      )
    }),
  )

  it.effect('replans the target of a day and keeps what was done', () =>
    Effect.gen(function* () {
      const dailyPlanRepository = yield* DailyPlanRepository
      const key = yield* planned

      const replanned = DailyPlanFixtures.planOn(0, {
        targetDate: DailyPlanFixtures.day(2),
        targetQuestionCount: QuestionCount.make(7),
        settingsVersion: DailyPlanSettingsVersion.make(2),
      })

      yield* dailyPlanRepository.countAnswer(key, DailyPlanFixtures.day(0))
      yield* dailyPlanRepository.replan(key, replanned)

      expect(yield* dailyPlanRepository.findPlan(key, DailyPlanFixtures.day(0))).toEqual(
        Option.some({ ...replanned, ...started, completedQuestionCount: 1 }),
      )
    }),
  )

  it.effect('finds the newest settings, whatever their mode', () =>
    Effect.gen(function* () {
      const dailyPlanRepository = yield* DailyPlanRepository
      const key = yield* newKey

      const newest: ReadonlyArray<DailyPlanSettings> = [
        DailyPlanFixtures.fixedCount(2, 5),
        {
          version: DailyPlanSettingsVersion.make(3),
          preference: { mode: targetDatePlanPreference, targetDate: DailyPlanFixtures.day(4) },
        },
        {
          version: DailyPlanSettingsVersion.make(4),
          preference: { mode: defaultPlanPreference },
        },
      ]

      expect(yield* dailyPlanRepository.findSettings(key)).toEqual(Option.none())

      for (const settings of newest) {
        yield* dailyPlanRepository.addSettings(key, settings)

        expect(yield* dailyPlanRepository.findSettings(key)).toEqual(Option.some(settings))
      }
    }),
  )

  it.effect('deletes the plans and settings of one exam part only', () =>
    Effect.gen(function* () {
      const dailyPlanRepository = yield* DailyPlanRepository
      const key = yield* planned
      const oral: DailyPlanKey = { ...key, part: oralExamAccess }

      yield* dailyPlanRepository.addSettings(key, DailyPlanFixtures.fixedCount(2, 5))
      yield* dailyPlanRepository.createPlan(oral, DailyPlanFixtures.planOn(0))
      yield* dailyPlanRepository.addSettings(oral, DailyPlanFixtures.fixedCount(2, 8))
      yield* dailyPlanRepository.deletePath(key)

      expect(yield* dailyPlanRepository.findPlan(key, DailyPlanFixtures.day(0))).toEqual(
        Option.none(),
      )
      expect(yield* dailyPlanRepository.findSettings(key)).toEqual(Option.none())
      expect(yield* dailyPlanRepository.findPlan(oral, DailyPlanFixtures.day(0))).toMatchObject(
        Option.some({ studyDay: DailyPlanFixtures.day(0) }),
      )
      expect(yield* dailyPlanRepository.findSettings(oral)).toEqual(
        Option.some(DailyPlanFixtures.fixedCount(2, 8)),
      )
    }),
  )
}
