import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import {
  badgeEarnedNotification,
  NotificationId,
  UnreadNotificationCount,
} from '@inzpro/domain/modules/notifications/notification'
import { Schema } from 'effect'
import { CursorPaginatedResponse } from '~api-contracts/utils/pagination.js'

export const BadgeEarnedNotification = Schema.Struct({
  kind: Schema.Literal(badgeEarnedNotification),
  id: NotificationId,
  badge: Schema.Struct({ code: BadgeCode }),
  createdAt: UtcIsoDateTime,
  readAt: Schema.NullOr(UtcIsoDateTime),
})

export type BadgeEarnedNotification = typeof BadgeEarnedNotification.Type

export const Notification = Schema.Union([BadgeEarnedNotification])

export type Notification = typeof Notification.Type

export const NotificationsResponse = CursorPaginatedResponse(Notification)

export type NotificationsResponse = typeof NotificationsResponse.Type

export const UnreadNotificationCountResponse = Schema.Struct({
  unreadCount: UnreadNotificationCount,
})

export type UnreadNotificationCountResponse = typeof UnreadNotificationCountResponse.Type
