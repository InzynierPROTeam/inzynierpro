import type {
  DailyPlan as DailyPlanResponse,
  DailyPlanSettings as DailyPlanSettingsResponse,
} from '@inzpro/api-contracts/modules/daily-plan/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import {
  examPassedDailyPlan,
  noMaterialDailyPlan,
  targetDatePlanPreference,
} from '@inzpro/domain/modules/daily-plan/daily-plan'

import type { DailyPlan, DailyPlanSettings } from '../domain/DailyPlan.js'

const toSettingsResponse = ({
  version,
  preference,
}: DailyPlanSettings): DailyPlanSettingsResponse => ({
  version,
  preference:
    preference.mode === targetDatePlanPreference
      ? { mode: preference.mode, targetDate: dateTimeUtcToUtcIsoDateTime(preference.targetDate) }
      : preference,
})

export const toResponse = (plan: DailyPlan): DailyPlanResponse => {
  const settings = toSettingsResponse(plan.settings)

  if (plan.status === noMaterialDailyPlan) {
    return { status: plan.status, settings }
  }

  if (plan.status === examPassedDailyPlan) {
    return { status: plan.status, examDate: dateTimeUtcToUtcIsoDateTime(plan.examDay), settings }
  }

  return {
    status: plan.status,
    settings,
    examDate: dateTimeUtcToUtcIsoDateTime(plan.examDay),
    targetDate: dateTimeUtcToUtcIsoDateTime(plan.targetDate),
    daysUntilExam: plan.daysUntilExam,
    targetQuestionCount: plan.targetQuestionCount,
    completedQuestionCount: plan.completedQuestionCount,
    questionsBehindPace: plan.questionsBehindPace,
  }
}
