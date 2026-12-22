import { Schema } from 'effect'

export class NotificationNotFound extends Schema.TaggedError<
  NotificationNotFound,
  { readonly brand: unique symbol }
>()('NotificationNotFound', {}) {}
