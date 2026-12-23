import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import {
  dailyCountPlanPreference,
  DailyPlanSettingsVersion,
  DailyQuestionCount,
  type DayCount,
  defaultDailyPlanSettingsVersion,
  defaultPlanPreference,
  type examPassedDailyPlan,
  type noMaterialDailyPlan,
  type ScheduledDailyPlanStatus,
  targetDatePlanPreference,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { DateTime } from 'effect'
import { Schema } from 'effect'

import { LearningRoundNumber } from './LearningRound.js'

export const DailyPlanRecord = Schema.Struct({
  studyDay: DateTimeUtc,
  round: LearningRoundNumber,
  targetDate: DateTimeUtc,
  remainingQuestionCount: QuestionCount,
  targetQuestionCount: QuestionCount,
  completedQuestionCount: QuestionCount,
  settingsVersion: DailyPlanSettingsVersion,
  roundCompletedAt: Schema.OptionFromNullOr(DateTimeUtc),
})

export type DailyPlanRecord = typeof DailyPlanRecord.Type

export type NewDailyPlan = Omit<DailyPlanRecord, 'completedQuestionCount' | 'roundCompletedAt'>

export const PlanPreference = Schema.Union([
  Schema.Struct({ mode: Schema.Literal(defaultPlanPreference) }),
  Schema.Struct({ mode: Schema.Literal(targetDatePlanPreference), targetDate: DateTimeUtc }),
  Schema.Struct({
    mode: Schema.Literal(dailyCountPlanPreference),
    dailyQuestionCount: DailyQuestionCount,
  }),
])

export type PlanPreference = typeof PlanPreference.Type

export const DailyPlanSettings = Schema.Struct({
  version: DailyPlanSettingsVersion,
  preference: PlanPreference,
})

export type DailyPlanSettings = typeof DailyPlanSettings.Type

export const defaultDailyPlanSettings: DailyPlanSettings = {
  version: defaultDailyPlanSettingsVersion,
  preference: { mode: defaultPlanPreference },
}

export type DailyPlan =
  | { readonly status: typeof noMaterialDailyPlan; readonly settings: DailyPlanSettings }
  | {
      readonly status: typeof examPassedDailyPlan
      readonly examDay: DateTime.Utc
      readonly settings: DailyPlanSettings
    }
  | {
      readonly status: ScheduledDailyPlanStatus
      readonly settings: DailyPlanSettings
      readonly examDay: DateTime.Utc
      readonly targetDate: DateTime.Utc
      readonly daysUntilExam: DayCount
      readonly targetQuestionCount: QuestionCount
      readonly completedQuestionCount: QuestionCount
      readonly questionsBehindPace: QuestionCount
    }

export type DailyPlanSettingsChange = {
  readonly preference: PlanPreference
  readonly expectedVersion: DailyPlanSettingsVersion
}
