import type {
  GetNotificationsEndpoint,
  GetUnreadNotificationCountEndpoint,
  MarkAllNotificationsReadEndpoint,
  MarkNotificationReadEndpoint,
} from '@inzpro/api-contracts/modules/notifications/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const getNotifications = (req: GetNotificationsRequest) =>
  apiAction(api => api.Notifications.GetNotifications(req))

export type GetNotificationsRequest = InferEndpointRequest<typeof GetNotificationsEndpoint>

export type GetNotificationsRes = Effect.Success<ReturnType<typeof getNotifications>>

export type GetNotificationsError = Effect.Error<ReturnType<typeof getNotifications>>

export const getUnreadNotificationCount = (req: GetUnreadNotificationCountRequest = {}) =>
  apiAction(api => api.Notifications.GetUnreadNotificationCount(req))

export type GetUnreadNotificationCountRequest = InferEndpointRequest<
  typeof GetUnreadNotificationCountEndpoint
>

export type GetUnreadNotificationCountRes = Effect.Success<
  ReturnType<typeof getUnreadNotificationCount>
>

export type GetUnreadNotificationCountError = Effect.Error<
  ReturnType<typeof getUnreadNotificationCount>
>

export const markNotificationRead = (req: MarkNotificationReadRequest) =>
  apiAction(api => api.Notifications.MarkNotificationRead(req))

export type MarkNotificationReadRequest = InferEndpointRequest<typeof MarkNotificationReadEndpoint>

export type MarkNotificationReadRes = Effect.Success<ReturnType<typeof markNotificationRead>>

export type MarkNotificationReadError = Effect.Error<ReturnType<typeof markNotificationRead>>

export const markAllNotificationsRead = (req: MarkAllNotificationsReadRequest = {}) =>
  apiAction(api => api.Notifications.MarkAllNotificationsRead(req))

export type MarkAllNotificationsReadRequest = InferEndpointRequest<
  typeof MarkAllNotificationsReadEndpoint
>

export type MarkAllNotificationsReadRes = Effect.Success<
  ReturnType<typeof markAllNotificationsRead>
>

export type MarkAllNotificationsReadError = Effect.Error<
  ReturnType<typeof markAllNotificationsRead>
>
