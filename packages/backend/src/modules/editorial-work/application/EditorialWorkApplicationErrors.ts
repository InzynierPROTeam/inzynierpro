import { Schema } from 'effect'

export class WorkItemNotFound extends Schema.TaggedError<
  WorkItemNotFound,
  { readonly brand: unique symbol }
>()('WorkItemNotFound', {}) {}
