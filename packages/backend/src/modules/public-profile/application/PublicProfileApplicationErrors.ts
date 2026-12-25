import { Schema } from 'effect'

export class ProfileNotFound extends Schema.TaggedError<
  ProfileNotFound,
  { readonly brand: unique symbol }
>()('ProfileNotFound', {}) {}
