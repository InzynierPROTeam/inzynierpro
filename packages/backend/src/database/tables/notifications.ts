import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { NotificationId } from '@inzpro/domain/modules/notifications/notification'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import { jsonColumn } from '~backend/database/JsonColumn.js'
import * as Table from '~backend/database/Table.js'

class NotificationsRow extends Model.Class<NotificationsRow>('api/database/NotificationsRow')({
  id: Model.GeneratedByDb(NotificationId),
  userId: UserId,
  kind: Schema.String,
  payload: jsonColumn(Schema.Unknown),
  readAt: Model.FieldOption(DateTimeUtc),
  createdAt: DateTimeUtc,
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const notifications = Table.make('notifications', NotificationsRow)
