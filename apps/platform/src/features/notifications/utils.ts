import type { UserId } from '@inzpro/domain/modules/identity/user'
import { unreadNotificationPriority } from '@inzpro/domain/modules/notifications/notification'
import { notificationsQueryOptions } from '@inzpro/queries/modules/notifications/queries'
import { apiHttpClient } from '~platform/lib/api-client'

import { notificationPanelLimit } from './config/panel'

export const unreadNotificationsLabel = (unreadCount: number) =>
  unreadCount === 0 ? 'Powiadomienia' : `Powiadomienia, nieprzeczytane: ${unreadCount}`

export const formatUnreadCount = (unreadCount: number) =>
  unreadCount > 99 ? '99+' : `${unreadCount}`

export const panelNotificationsQueryOptions = (userId: UserId) =>
  notificationsQueryOptions(apiHttpClient, userId, {
    query: { priority: unreadNotificationPriority, limit: notificationPanelLimit },
  })
