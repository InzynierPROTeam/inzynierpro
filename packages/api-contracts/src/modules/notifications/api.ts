import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { InvalidRequest } from '~api-contracts/utils/api-error.js'

import { NotificationNotFound } from './errors.js'
import { NotificationParams, NotificationsQuery } from './requests.js'
import { NotificationsResponse, UnreadNotificationCountResponse } from './responses.js'

export const GetNotificationsEndpoint = HttpApiEndpoint.get('GetNotifications', '/notifications', {
  query: NotificationsQuery,
  success: NotificationsResponse,
  error: [InvalidRequest],
}).middleware(AccountReadLimit)

export const GetUnreadNotificationCountEndpoint = HttpApiEndpoint.get(
  'GetUnreadNotificationCount',
  '/notifications/unread-count',
  {
    success: UnreadNotificationCountResponse,
  },
).middleware(AccountReadLimit)

export const MarkNotificationReadEndpoint = HttpApiEndpoint.put(
  'MarkNotificationRead',
  '/notifications/:notificationId/read',
  {
    params: NotificationParams,
    success: UnreadNotificationCountResponse,
    error: [InvalidRequest, NotificationNotFound],
  },
).middleware(AccountWriteLimit)

export const MarkAllNotificationsReadEndpoint = HttpApiEndpoint.put(
  'MarkAllNotificationsRead',
  '/notifications/read',
  {
    success: UnreadNotificationCountResponse,
  },
).middleware(AccountWriteLimit)

export const NotificationsApi = HttpApiGroup.make('Notifications')
  .add(GetNotificationsEndpoint)
  .add(GetUnreadNotificationCountEndpoint)
  .add(MarkNotificationReadEndpoint)
  .add(MarkAllNotificationsReadEndpoint)
  .middleware(Authentication)
