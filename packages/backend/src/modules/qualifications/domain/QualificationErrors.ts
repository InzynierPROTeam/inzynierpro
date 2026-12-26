import { Schema } from 'effect'

export class ExamSessionNotSelectable extends Schema.TaggedError<
  ExamSessionNotSelectable,
  { readonly brand: unique symbol }
>()('ExamSessionNotSelectable', {}) {}

export class DistrictChamberNotSelectable extends Schema.TaggedError<
  DistrictChamberNotSelectable,
  { readonly brand: unique symbol }
>()('DistrictChamberNotSelectable', {}) {}
