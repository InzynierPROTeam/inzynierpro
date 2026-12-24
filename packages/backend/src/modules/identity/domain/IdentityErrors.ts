import { Schema } from 'effect'

export class InvalidProfileName extends Schema.TaggedError<
  InvalidProfileName,
  { readonly brand: unique symbol }
>()('InvalidProfileName', {}) {}
