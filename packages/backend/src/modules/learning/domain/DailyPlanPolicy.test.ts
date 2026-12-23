import { describe, expect, it } from '@effect/vitest'
import {
  dailyCountPlanPreference,
  DailyPlanSettingsVersion,
  DailyQuestionCount,
  defaultPlanPreference,
  examPassedDailyPlan,
  finalDaysDailyPlan,
  maxDailyQuestionCount,
  noMaterialDailyPlan,
  plannedDailyPlan,
  roundCompletedDailyPlan,
  targetDatePlanPreference,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { addWarsawDays, formatWarsawIsoDate, getDaysUntil } from '@inzpro/utils/date'
import { DateTime, Effect, Option, Result, Schema } from 'effect'

import {
  type DailyPlanRecord,
  type DailyPlanSettings,
  defaultDailyPlanSettings,
  type NewDailyPlan,
  type PlanPreference,
} from './DailyPlan.js'
import { InvalidPlanPreference, StaleDailyPlanSettings } from './DailyPlanErrors.js'
import * as DailyPlanPolicy from './DailyPlanPolicy.js'
import { LearningRoundNumber } from './LearningRound.js'
import { studyDayOf } from './StudyDay.js'

const now = DateTime.makeUnsafe('2027-03-20T10:00:00.000Z')
const today = studyDayOf(now).start
const day = (offset: number) => addWarsawDays(today, offset)
const examIn = (days: number) => DateTime.add(day(days), { hours: 9 })

const progressOf = (questionCount: number, covered: number, round = 1) => ({
  round: LearningRoundNumber.make(round),
  questionCount: QuestionCount.make(questionCount),
  coveredQuestionCount: QuestionCount.make(covered),
})

const settingsOf = (preference: PlanPreference, version = 1): DailyPlanSettings => ({
  version: DailyPlanSettingsVersion.make(version),
  preference,
})

const byDate = (offset: number): PlanPreference => ({
  mode: targetDatePlanPreference,
  targetDate: day(offset),
})

const perDay = (count: number): PlanPreference => ({
  mode: dailyCountPlanPreference,
  dailyQuestionCount: DailyQuestionCount.make(count),
})

const recordOf = (
  plan: NewDailyPlan,
  completed = 0,
  roundCompletedAt: Option.Option<DateTime.Utc> = Option.none(),
): DailyPlanRecord => ({
  ...plan,
  completedQuestionCount: QuestionCount.make(completed),
  roundCompletedAt,
})

const draft = (
  examDays: number,
  questions: number,
  preference: PlanPreference = { mode: defaultPlanPreference },
) =>
  Option.getOrThrow(
    DailyPlanPolicy.draftDailyPlan({
      now,
      examAt: examIn(examDays),
      progress: progressOf(questions, 0),
      settings: settingsOf(preference),
    }),
  )

const targets = [
  ['by default finishes a week before the exam', 16, undefined, 9, 4],
  ['gives the last week to the day before the exam', 7, undefined, 6, 5],
  ['asks for nothing on the exam day', 0, undefined, 0, 0],
  ['keeps an own target date', 16, byDate(4), 4, 7],
  ['falls back to the day before once the own date passed', 16, byDate(-1), 15, 3],
  ['falls back when the own date is not before the exam', 3, byDate(3), 2, 12],
  ['ends a fixed count on the day the questions run out', 16, perDay(10), 3, 10],
  ['gives no more than is left to a large fixed count', 16, perDay(100), 0, 35],
] as const

const Offset = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 400 }))
const Count = Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 3000 }))

const PerDay = Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: maxDailyQuestionCount }))

const AnyPreference = Schema.Union([
  Schema.Struct({ mode: Schema.Literal(defaultPlanPreference) }),
  Schema.Struct({ mode: Schema.Literal(targetDatePlanPreference), offset: Offset }),
  Schema.Struct({ mode: Schema.Literal(dailyCountPlanPreference), count: PerDay }),
])

const preferenceFrom = (given: typeof AnyPreference.Type): PlanPreference => {
  switch (given.mode) {
    case defaultPlanPreference:
      return { mode: given.mode }
    case targetDatePlanPreference:
      return byDate(given.offset)
    case dailyCountPlanPreference:
      return perDay(given.count)
  }
}

describe('DailyPlanPolicy', () => {
  it.each(targets)('%s', (_, examDays, preference, targetDay, target) => {
    const plan = draft(examDays, 35, preference)

    expect(plan.targetDate).toEqual(day(targetDay))
    expect(plan.targetQuestionCount).toBe(target)
    expect(plan.remainingQuestionCount).toBe(35)
    expect(plan.studyDay).toEqual(today)
  })

  it('plans nothing after the exam day or without questions', () => {
    const input = { now, settings: defaultDailyPlanSettings }

    expect(
      DailyPlanPolicy.draftDailyPlan({ ...input, examAt: examIn(-1), progress: progressOf(35, 0) }),
    ).toEqual(Option.none())
    expect(
      DailyPlanPolicy.draftDailyPlan({ ...input, examAt: examIn(30), progress: progressOf(0, 0) }),
    ).toEqual(Option.none())
  })

  it('plans the whole next round once the round is complete', () => {
    const plan = DailyPlanPolicy.draftDailyPlan({
      now,
      examAt: examIn(16),
      progress: progressOf(35, 35, 2),
      settings: defaultDailyPlanSettings,
    })

    expect(Option.getOrThrow(plan)).toMatchObject({ round: 3, remainingQuestionCount: 35 })
  })

  it('matches the recorded plans of a learner who does each day exactly', () => {
    const examAt = examIn(16)
    let progress = progressOf(35, 0)

    const plans = Array.from({ length: 13 }, (_, index) => {
      const plan = Option.getOrThrow(
        DailyPlanPolicy.draftDailyPlan({
          now: DateTime.add(day(index), { hours: 12 }),
          examAt,
          progress,
          settings: defaultDailyPlanSettings,
        }),
      )

      progress = progressOf(
        35,
        35 - plan.remainingQuestionCount + plan.targetQuestionCount,
        plan.round,
      )

      return [
        formatWarsawIsoDate(plan.studyDay),
        plan.round,
        plan.remainingQuestionCount,
        plan.targetQuestionCount,
        formatWarsawIsoDate(plan.targetDate),
      ]
    })

    expect(plans).toEqual([
      ['2027-03-20', 1, 35, 4, '2027-03-29'],
      ['2027-03-21', 1, 31, 4, '2027-03-29'],
      ['2027-03-22', 1, 27, 4, '2027-03-29'],
      ['2027-03-23', 1, 23, 4, '2027-03-29'],
      ['2027-03-24', 1, 19, 4, '2027-03-29'],
      ['2027-03-25', 1, 15, 3, '2027-03-29'],
      ['2027-03-26', 1, 12, 3, '2027-03-29'],
      ['2027-03-27', 1, 9, 3, '2027-03-29'],
      ['2027-03-28', 1, 6, 3, '2027-03-29'],
      ['2027-03-29', 1, 3, 1, '2027-04-04'],
      ['2027-03-30', 1, 2, 1, '2027-04-04'],
      ['2027-03-31', 1, 1, 1, '2027-04-04'],
      ['2027-04-01', 2, 35, 9, '2027-04-04'],
    ])
  })

  it.prop(
    'never asks for more than is left and never ends before today',
    [Offset, Count, AnyPreference],
    ([examDays, questions, given]) => {
      const plan = draft(examDays, questions, preferenceFrom(given))

      expect(plan.targetQuestionCount).toBeLessThanOrEqual(plan.remainingQuestionCount)
      expect(getDaysUntil(plan.targetDate, today)).toBeGreaterThanOrEqual(0)
    },
  )

  it.prop(
    'finishes by its target date when every day is done in full',
    [Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 400 })), Count, AnyPreference],
    ([examDays, questions, given]) => {
      const plan = draft(examDays, questions, preferenceFrom(given))
      const daysLeft = getDaysUntil(plan.targetDate, today) + 1

      expect(plan.targetQuestionCount * daysLeft).toBeGreaterThanOrEqual(questions)
    },
  )

  it('replans today from the uncovered count of the morning', () => {
    const record = recordOf(draft(16, 35), 2)

    expect(
      DailyPlanPolicy.replanDailyPlan({
        now,
        examAt: examIn(16),
        record,
        settings: settingsOf(perDay(10), 2),
      }),
    ).toEqual(
      Option.some({
        studyDay: today,
        round: record.round,
        remainingQuestionCount: 35,
        targetDate: day(3),
        targetQuestionCount: 10,
        settingsVersion: 2,
      }),
    )
  })

  it('leaves the plan alone when the exam day has already passed', () => {
    expect(
      DailyPlanPolicy.replanDailyPlan({
        now,
        examAt: examIn(-1),
        record: recordOf(draft(16, 35)),
        settings: defaultDailyPlanSettings,
      }),
    ).toEqual(Option.none())
  })

  it('counts only answers that cover another question', () => {
    const before = progressOf(3, 1)

    expect(DailyPlanPolicy.isCountedPlanAnswer({ before, after: progressOf(3, 2) })).toBe(true)
    expect(DailyPlanPolicy.isCountedPlanAnswer({ before, after: before })).toBe(false)
    expect(DailyPlanPolicy.closesPlannedRound({ before, after: progressOf(3, 2) })).toBe(false)
    expect(DailyPlanPolicy.closesPlannedRound({ before, after: progressOf(3, 3) })).toBe(true)
  })

  const completions = [
    ['below the target', 4, 3, false, false, true],
    ['on the target', 4, 4, false, true, false],
    ['past a target lowered during the day', 4, 6, false, true, false],
    ['after the round was already closed', 4, 6, true, false, false],
    ['with nothing to do', 0, 1, false, false, false],
  ] as const

  it.each(completions)(
    'judges a day %s',
    (_, target, completed, isRoundClosed, reaches, isShort) => {
      const record = recordOf(
        { ...draft(16, 35), targetQuestionCount: QuestionCount.make(target) },
        completed,
        isRoundClosed ? Option.some(now) : Option.none(),
      )

      expect(DailyPlanPolicy.reachesPlanTarget(record)).toBe(reaches)
      expect(DailyPlanPolicy.closesRoundShortOfTarget(record)).toBe(isShort)
    },
  )

  const change = (preference: PlanPreference, expectedVersion: number) =>
    DailyPlanPolicy.changedDailyPlanSettings({
      now,
      examAt: examIn(16),
      current: settingsOf(perDay(5), 3),
      preference,
      expectedVersion: DailyPlanSettingsVersion.make(expectedVersion),
    })

  it.effect('changes nothing for the preference in force, whatever version was seen', () =>
    Effect.gen(function* () {
      expect(yield* change(perDay(5), 1)).toEqual(Option.none())
    }),
  )

  it.effect('gives a new preference the next version, with its target date at midnight', () =>
    Effect.gen(function* () {
      const preference = {
        mode: targetDatePlanPreference,
        targetDate: DateTime.add(day(4), { hours: 15 }),
      } as const

      expect(yield* change(preference, 3)).toEqual(Option.some(settingsOf(byDate(4), 4)))
    }),
  )

  it.effect('refuses a stale version before it looks at the date', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(change(byDate(99), 2))).toBeInstanceOf(StaleDailyPlanSettings)
    }),
  )

  it.effect.prop(
    'accepts an own date only from today to the day before the exam',
    [Schema.Int.check(Schema.isBetween({ minimum: -30, maximum: 60 }))],
    ([offset]) =>
      Effect.gen(function* () {
        const result = yield* Effect.result(change(byDate(offset), 3))

        expect(Result.getFailure(result)).toEqual(
          offset >= 0 && offset < 16 ? Option.none() : Option.some(new InvalidPlanPreference()),
        )
      }),
  )

  const view = (
    examDays: number,
    record: Option.Option<DailyPlanRecord>,
    paceStart: Option.Option<DailyPlanRecord> = record,
    settings: DailyPlanSettings = defaultDailyPlanSettings,
  ) => DailyPlanPolicy.dailyPlanOf({ now, examAt: examIn(examDays), record, paceStart, settings })

  it('reports a passed exam and a path without material', () => {
    expect(view(-1, Option.none())).toEqual({
      status: examPassedDailyPlan,
      examDay: day(-1),
      settings: defaultDailyPlanSettings,
    })
    expect(view(16, Option.none())).toEqual({
      status: noMaterialDailyPlan,
      settings: defaultDailyPlanSettings,
    })
  })

  it('tells how far behind a dated plan the learner is', () => {
    const morning = recordOf(draft(16, 35), 1)
    const fourDaysAgo = recordOf({ ...draft(16, 35), studyDay: day(-4) }, 0)

    expect(view(16, Option.some(morning), Option.some(fourDaysAgo))).toEqual({
      status: plannedDailyPlan,
      settings: defaultDailyPlanSettings,
      examDay: day(16),
      targetDate: day(9),
      daysUntilExam: 16,
      targetQuestionCount: 4,
      completedQuestionCount: 1,
      questionsBehindPace: 9,
    })
  })

  it('tells how far behind a fixed count the learner is', () => {
    const settings = settingsOf(perDay(5))
    const threeDaysAgo = recordOf({ ...draft(16, 35, perDay(5)), studyDay: day(-3) }, 0)
    const morning = recordOf(draft(16, 30, perDay(5)), 2)

    expect(view(16, Option.some(morning), Option.some(threeDaysAgo), settings)).toMatchObject({
      status: plannedDailyPlan,
      questionsBehindPace: 8,
    })
  })

  const statuses = [
    ['never marks a fixed count as final days', 5, perDay(5), 0, plannedDailyPlan],
    ['marks an own date that has passed as final days', 16, byDate(-1), 15, finalDaysDailyPlan],
    ['keeps an own date inside the last week', 5, byDate(3), 3, plannedDailyPlan],
  ] as const

  it.each(statuses)('%s', (_, examDays, preference, targetDay, status) => {
    const record = recordOf(draft(examDays, 5, preference))

    expect(view(examDays, Option.some(record), undefined, settingsOf(preference))).toMatchObject({
      status,
      targetDate: day(targetDay),
    })
  })

  it('marks the last week, the exam day and a finished round', () => {
    expect(view(5, Option.some(recordOf(draft(5, 35))))).toMatchObject({
      status: finalDaysDailyPlan,
    })
    expect(view(0, Option.some(recordOf(draft(0, 35))))).toMatchObject({
      status: finalDaysDailyPlan,
      targetQuestionCount: 0,
      questionsBehindPace: 0,
    })
    expect(view(16, Option.some(recordOf(draft(16, 35), 3, Option.some(now))))).toMatchObject({
      status: roundCompletedDailyPlan,
      targetQuestionCount: 0,
      completedQuestionCount: 3,
      questionsBehindPace: 0,
    })
  })
})
