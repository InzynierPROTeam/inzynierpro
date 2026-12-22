import {
  badgeEarnedNotification,
  materialUpdateNotification,
  reportResolvedNotification,
  unreadNotificationPriority,
} from '@inzpro/domain/modules/notifications/notification'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { NotificationsReader } from '../application/NotificationsReader.js'
import type { Notification } from '../domain/NotificationModel.js'
import { makeNotificationStatements, type NotificationRow } from './NotificationsStatements.js'

const notificationFromRow = (row: typeof NotificationRow.Type): Notification => {
  const common = { id: row.id, createdAt: row.createdAt, readAt: Option.fromNullOr(row.readAt) }

  switch (row.kind) {
    case badgeEarnedNotification:
      return { ...common, kind: row.kind, ...row.payload }
    case materialUpdateNotification:
      return { ...common, kind: row.kind, ...row.payload }
    case reportResolvedNotification:
      return { ...common, kind: row.kind, ...row.payload }
  }
}

export const layer = Layer.effect(
  NotificationsReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeNotificationStatements(sql)

    return NotificationsReader.of({
      notifications: Effect.fn('NotificationsReader.notifications')(function* (userId, request) {
        const paginate =
          request.priority === unreadNotificationPriority
            ? statements.paginateUnreadFirst
            : statements.paginateNewestFirst

        const page = yield* paginate({ userId }, request)

        return mapCursorPage(page, notificationFromRow)
      }, InfrastructureError.wrap('NotificationsReader')),
      unreadCount: Effect.fn('NotificationsReader.unreadCount')(function* (userId) {
        const { unreadCount } = yield* statements.countUnread(userId)

        return unreadCount
      }, InfrastructureError.wrap('NotificationsReader')),
    })
  }),
)
