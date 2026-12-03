import type { Notification as NotificationDto } from '@inzpro/api-contracts/modules/notifications/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'

import type { Notification } from '../domain/notification.model.js'

export const toNotificationDto = (notification: Notification): NotificationDto => ({
  kind: notification.kind,
  id: notification.id,
  badge: { code: notification.badgeCode },
  createdAt: dateTimeUtcToUtcIsoDateTime(notification.createdAt),
  readAt: Option.getOrNull(Option.map(notification.readAt, dateTimeUtcToUtcIsoDateTime)),
})
