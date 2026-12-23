import { describe, expect, it } from '@effect/vitest'
import { DailyPlan as DailyPlanResponse } from '@inzpro/api-contracts/modules/daily-plan/responses'
import {
  DailyPlanSettingsVersion,
  DayCount,
  examPassedDailyPlan,
  noMaterialDailyPlan,
  plannedDailyPlan,
  targetDatePlanPreference,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { DateTime, Schema } from 'effect'

import { type DailyPlan, defaultDailyPlanSettings } from '../domain/DailyPlan.js'
import * as SharedDailyPlanResponseMapper from './SharedDailyPlanResponseMapper.js'

const examDate = '2027-05-20T22:00:00.000Z'
const targetDate = '2027-05-13T22:00:00.000Z'
const version = DailyPlanSettingsVersion.make(2)

const dated = {
  version,
  preference: {
    mode: targetDatePlanPreference,
    targetDate: DateTime.makeUnsafe(targetDate),
  },
} as const

const plans: ReadonlyArray<readonly [DailyPlan, unknown]> = [
  [
    { status: noMaterialDailyPlan, settings: defaultDailyPlanSettings },
    { status: noMaterialDailyPlan, settings: defaultDailyPlanSettings },
  ],
  [
    { status: examPassedDailyPlan, examDay: DateTime.makeUnsafe(examDate), settings: dated },
    {
      status: examPassedDailyPlan,
      examDate,
      settings: { version, preference: { mode: targetDatePlanPreference, targetDate } },
    },
  ],
  [
    {
      status: plannedDailyPlan,
      settings: defaultDailyPlanSettings,
      examDay: DateTime.makeUnsafe(examDate),
      targetDate: DateTime.makeUnsafe(targetDate),
      daysUntilExam: DayCount.make(30),
      targetQuestionCount: QuestionCount.make(4),
      completedQuestionCount: QuestionCount.make(1),
      questionsBehindPace: QuestionCount.make(2),
    },
    {
      status: plannedDailyPlan,
      settings: defaultDailyPlanSettings,
      examDate,
      targetDate,
      daysUntilExam: 30,
      targetQuestionCount: 4,
      completedQuestionCount: 1,
      questionsBehindPace: 2,
    },
  ],
]

describe('SharedDailyPlanResponseMapper', () => {
  it.each(plans)('answers the contract shape of $0.status', (plan, expected) => {
    const response = SharedDailyPlanResponseMapper.toResponse(plan)

    expect(response).toEqual(expected)
    expect(Schema.is(DailyPlanResponse)(response)).toBe(true)
  })
})
