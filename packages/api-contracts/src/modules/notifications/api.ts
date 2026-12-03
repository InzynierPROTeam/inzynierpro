import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import {
  InternalServerError,
  InvalidRequest,
  RateLimitExceeded,
} from '~api-contracts/utils/api-error.js'

import { NotificationNotFound } from './errors.js'
import { NotificationParams, NotificationsQuery } from './requests.js'
import { NotificationsResponse, UnreadNotificationCountResponse } from './responses.js'

export const GetNotificationsEndpoint = HttpApiEndpoint.get('GetNotifications', '/notifications', {
  query: NotificationsQuery,
  success: NotificationsResponse,
  error: [InternalServerError, RateLimitExceeded, InvalidRequest],
})

export const GetUnreadNotificationCountEndpoint = HttpApiEndpoint.get(
  'GetUnreadNotificationCount',
  '/notifications/unread-count',
  {
    success: UnreadNotificationCountResponse,
    error: [InternalServerError, RateLimitExceeded],
  },
)

export const MarkNotificationReadEndpoint = HttpApiEndpoint.put(
  'MarkNotificationRead',
  '/notifications/:notificationId/read',
  {
    params: NotificationParams,
    success: UnreadNotificationCountResponse,
    error: [InternalServerError, RateLimitExceeded, InvalidRequest, NotificationNotFound],
  },
)

export const MarkAllNotificationsReadEndpoint = HttpApiEndpoint.put(
  'MarkAllNotificationsRead',
  '/notifications/read',
  {
    success: UnreadNotificationCountResponse,
    error: [InternalServerError, RateLimitExceeded],
  },
)

export const NotificationsApi = HttpApiGroup.make('Notifications')
  .add(GetNotificationsEndpoint)
  .add(GetUnreadNotificationCountEndpoint)
  .add(MarkNotificationReadEndpoint)
  .add(MarkAllNotificationsReadEndpoint)
  .middleware(Authentication)
