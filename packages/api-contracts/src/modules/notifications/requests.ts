import {
  NotificationId,
  NotificationPriority,
} from '@inzpro/domain/modules/notifications/notification'
import { Schema } from 'effect'
import { CursorPagination } from '~api-contracts/utils/pagination.js'

export const NotificationsQuery = Schema.Struct({
  ...CursorPagination.fields,
  priority: Schema.optional(NotificationPriority),
})

export type NotificationsQuery = typeof NotificationsQuery.Type

export const NotificationParams = Schema.Struct({ notificationId: NotificationId })

export type NotificationParams = typeof NotificationParams.Type
