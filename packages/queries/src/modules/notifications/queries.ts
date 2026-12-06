import {
  getNotifications,
  type GetNotificationsRequest,
  getUnreadNotificationCount,
  type GetUnreadNotificationCountRequest,
} from '@inzpro/api-client/modules/notifications'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import {
  effectInfiniteQueryOptions,
  effectQueryOptions,
} from '~queries/lib/effect-query-options.js'

import { notificationKeys } from './keys.js'

export const notificationsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetNotificationsRequest,
) =>
  effectQueryOptions(
    notificationKeys.getNotifications(userId, req),
    getNotifications(req),
    httpClient,
  )

export const notificationsInfiniteQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetNotificationsRequest,
) =>
  effectInfiniteQueryOptions(
    notificationKeys.getNotificationsInfinite(userId, req),
    cursor => getNotifications({ ...req, query: { ...req.query, cursor } }),
    httpClient,
    req.query.cursor,
  )

export const unreadNotificationCountQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetUnreadNotificationCountRequest = {},
) =>
  effectQueryOptions(
    notificationKeys.getUnreadNotificationCount(userId, req),
    getUnreadNotificationCount(req),
    httpClient,
  )
