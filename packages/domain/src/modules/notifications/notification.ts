import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

export const NotificationId = Uuid.pipe(Schema.brand('NotificationId'))

export type NotificationId = typeof NotificationId.Type

export const badgeEarnedNotification = 'badge_earned'
export const materialUpdateNotification = 'material_update'
export const reportResolvedNotification = 'report_resolved'

export const UnreadNotificationCount = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)).pipe(
  Schema.brand('UnreadNotificationCount'),
)

export type UnreadNotificationCount = typeof UnreadNotificationCount.Type
