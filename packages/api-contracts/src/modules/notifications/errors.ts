import { Schema } from 'effect'
import { contractError, NotFoundAnnotations } from '~api-contracts/utils/api-error.js'

export class NotificationNotFound extends Schema.TaggedError<
  NotificationNotFound,
  { readonly brand: unique symbol }
>()(
  'NotificationNotFound',
  contractError('notification_not_found', 'This notification does not exist.'),
  NotFoundAnnotations(),
) {}
