import { Schema } from 'effect'
import {
  BadRequestAnnotations,
  ConflictAnnotations,
  contractError,
} from '~api-contracts/utils/api-error.js'

export class InvalidDailyPlanSettings extends Schema.TaggedError<
  InvalidDailyPlanSettings,
  { readonly brand: unique symbol }
>()(
  'InvalidDailyPlanSettings',
  contractError(
    'invalid_daily_plan_settings',
    'The preparation end date must fall between today and the day before the exam.',
  ),
  BadRequestAnnotations(),
) {}

export class DailyPlanSettingsConflict extends Schema.TaggedError<
  DailyPlanSettingsConflict,
  { readonly brand: unique symbol }
>()(
  'DailyPlanSettingsConflict',
  contractError(
    'daily_plan_settings_conflict',
    'The plan settings changed in the meantime. Review them and try again.',
  ),
  ConflictAnnotations(),
) {}
