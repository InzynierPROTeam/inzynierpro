import {
  DailyPlanSettingsConflict,
  InvalidDailyPlanSettings,
} from '@inzpro/api-contracts/modules/daily-plan/errors'
import { Effect } from 'effect'

export const invalidDailyPlanSettings = Effect.fail(new InvalidDailyPlanSettings())

export const dailyPlanSettingsConflict = Effect.fail(new DailyPlanSettingsConflict())
