import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  badgeEarnedNotification,
  examDateChangeNotification,
  materialUpdateNotification,
  NotificationId,
  reportResolvedNotification,
} from '@inzpro/domain/modules/notifications/notification'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import { jsonColumn } from '~backend/runtime/database/JsonColumn.js'
import * as Table from '~backend/runtime/database/Table.js'

class NotificationsRow extends Model.Class<NotificationsRow>('backend/database/NotificationsRow')({
  id: Model.GeneratedByDb(NotificationId),
  userId: UserId,
  kind: Schema.Literals([
    badgeEarnedNotification,
    materialUpdateNotification,
    reportResolvedNotification,
    examDateChangeNotification,
  ]),
  payload: jsonColumn(Schema.Record(Schema.String, Schema.Unknown)),
  readAt: Model.FieldOption(DateTimeUtc),
  createdAt: DateTimeUtc,
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const notifications = Table.make('notifications', NotificationsRow)
