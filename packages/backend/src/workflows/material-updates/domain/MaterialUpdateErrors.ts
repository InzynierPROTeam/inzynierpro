import { Schema } from 'effect'

export class MaterialUpdateNotFound extends Schema.TaggedError<
  MaterialUpdateNotFound,
  { readonly brand: unique symbol }
>()('MaterialUpdateNotFound', {}) {}
