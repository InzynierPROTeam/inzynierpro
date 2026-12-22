import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { NotificationId } from '@inzpro/domain/modules/notifications/notification'
import { Model } from 'effect/schema'
import { jsonColumn } from '~backend/database/JsonColumn.js'
import * as Table from '~backend/database/Table.js'
import { NotificationContent } from '~backend/modules/notifications/domain/Notification.js'

class NotificationsRow extends Model.Class<NotificationsRow>('api/database/NotificationsRow')({
  id: Model.GeneratedByDb(NotificationId),
  userId: UserId,
  content: jsonColumn(NotificationContent),
  readAt: Model.FieldOption(DateTimeUtc),
  createdAt: DateTimeUtc,
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const notifications = Table.make('notifications', NotificationsRow)
