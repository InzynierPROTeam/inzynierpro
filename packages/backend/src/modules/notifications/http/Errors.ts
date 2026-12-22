import { NotificationNotFound } from '@inzpro/api-contracts/modules/notifications/errors'
import { Effect } from 'effect'

export const notificationNotFound = Effect.fail(new NotificationNotFound())
