import { NotificationNotFound } from '@inzpro/api-contracts/modules/notifications/errors'
import { Effect } from 'effect'
import { logAndFailInternalServerError } from '~backend/runtime/http/InternalServerError.js'

export const failNotificationsRead = logAndFailInternalServerError(
  'Could not read the notifications.',
)

export const failNotificationsWrite = logAndFailInternalServerError(
  'Could not update the notifications.',
)

export const notificationNotFound = Effect.fail(
  new NotificationNotFound({
    type: 'notification_not_found',
    message: 'This notification does not exist.',
  }),
)
