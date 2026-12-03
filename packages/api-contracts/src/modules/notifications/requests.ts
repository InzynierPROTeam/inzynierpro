import { NotificationId } from '@inzpro/domain/modules/notifications/notification'
import { Schema } from 'effect'
import { CursorPagination } from '~api-contracts/utils/pagination.js'

export const NotificationsQuery = CursorPagination

export type NotificationsQuery = typeof NotificationsQuery.Type

export const NotificationParams = Schema.Struct({ notificationId: NotificationId })

export type NotificationParams = typeof NotificationParams.Type
