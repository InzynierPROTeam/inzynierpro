import { Schema } from 'effect'

export class StaleUserQualificationPath extends Schema.TaggedError<
  StaleUserQualificationPath,
  { readonly brand: unique symbol }
>()('StaleUserQualificationPath', {}) {}
