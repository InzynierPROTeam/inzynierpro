import { Schema } from 'effect'

export class StudySessionNotFound extends Schema.TaggedError<
  StudySessionNotFound,
  { readonly brand: unique symbol }
>()('StudySessionNotFound', {}) {}
