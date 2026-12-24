import { Schema } from 'effect'

export class StalePathConfiguration extends Schema.TaggedError<
  StalePathConfiguration,
  { readonly brand: unique symbol }
>()('StalePathConfiguration', {}) {}

export class UserPathLimitReached extends Schema.TaggedError<
  UserPathLimitReached,
  { readonly brand: unique symbol }
>()('UserPathLimitReached', {}) {}

export class DistrictChamberUnavailable extends Schema.TaggedError<
  DistrictChamberUnavailable,
  { readonly brand: unique symbol }
>()('DistrictChamberUnavailable', {}) {}

export class ChecklistNotCurrent extends Schema.TaggedError<
  ChecklistNotCurrent,
  { readonly brand: unique symbol }
>()('ChecklistNotCurrent', {}) {}

export class ChecklistItemNotFound extends Schema.TaggedError<
  ChecklistItemNotFound,
  { readonly brand: unique symbol }
>()('ChecklistItemNotFound', {}) {}
