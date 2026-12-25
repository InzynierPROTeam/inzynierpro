import { Schema } from 'effect'

export class OralRevisionNotInSession extends Schema.TaggedError<
  OralRevisionNotInSession,
  { readonly brand: unique symbol }
>()('OralRevisionNotInSession', {}) {}

export class OralQuestionAlreadyAssessed extends Schema.TaggedError<
  OralQuestionAlreadyAssessed,
  { readonly brand: unique symbol }
>()('OralQuestionAlreadyAssessed', {}) {}

export class DistrictChamberNotChosen extends Schema.TaggedError<
  DistrictChamberNotChosen,
  { readonly brand: unique symbol }
>()('DistrictChamberNotChosen', {}) {}
