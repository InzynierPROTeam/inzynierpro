import type { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import type {
  badgeEarnedNotification,
  NotificationId,
} from '@inzpro/domain/modules/notifications/notification'
import type { DateTime, Option } from 'effect'

export type NewBadgeEarnedNotification = {
  readonly kind: typeof badgeEarnedNotification
  readonly badgeCode: BadgeCode
}

export type NewNotification = NewBadgeEarnedNotification

export type Notification = NewNotification & {
  readonly id: NotificationId
  readonly createdAt: DateTime.Utc
  readonly readAt: Option.Option<DateTime.Utc>
}
