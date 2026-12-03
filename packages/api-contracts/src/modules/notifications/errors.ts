import { Schema } from 'effect'
import { errorFields, NotFoundAnnotations } from '~api-contracts/utils/api-error.js'

export class NotificationNotFound extends Schema.TaggedError<
  NotificationNotFound,
  { readonly brand: unique symbol }
>()('NotificationNotFound', errorFields('notification_not_found'), NotFoundAnnotations()) {}
