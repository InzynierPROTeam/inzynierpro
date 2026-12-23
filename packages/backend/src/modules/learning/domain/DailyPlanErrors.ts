import { Schema } from 'effect'

export class StaleDailyPlanSettings extends Schema.TaggedError<
  StaleDailyPlanSettings,
  { readonly brand: unique symbol }
>()('StaleDailyPlanSettings', {}) {}

export class InvalidPlanPreference extends Schema.TaggedError<
  InvalidPlanPreference,
  { readonly brand: unique symbol }
>()('InvalidPlanPreference', {}) {}
