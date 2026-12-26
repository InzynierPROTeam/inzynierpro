import { unreadNotificationPriority } from '@inzpro/domain/modules/notifications/notification'
import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { NotificationReader } from '../../application/ports/NotificationReader.js'
import { makeNotificationReadStatements } from './NotificationReadStatements.js'

export const layer = Layer.effect(
  NotificationReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeNotificationReadStatements(sql)

    return NotificationReader.of({
      findPage: Effect.fn('Notifications.SqlNotificationReader.findPage')(function* (
        userId,
        request,
      ) {
        const paginate =
          request.priority === unreadNotificationPriority
            ? statements.paginateUnreadFirst
            : statements.paginateNewestFirst

        const page = yield* paginate({ userId }, request)

        return mapCursorPage(page, ({ isRead: _isRead, ...notification }) => notification)
      }, InfrastructureError.wrap('NotificationReader')),
      countUnread: Effect.fn('Notifications.SqlNotificationReader.countUnread')(function* (userId) {
        const { unreadCount } = yield* statements.countUnread(userId)

        return unreadCount
      }, InfrastructureError.wrap('NotificationReader')),
    })
  }),
)
