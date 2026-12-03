import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import {
  badgeEarnedNotification,
  NotificationId,
  UnreadNotificationCount,
} from '@inzpro/domain/modules/notifications/notification'
import { Effect, Layer, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { makeCursorPaginator } from '~api/lib/cursor-pagination.js'

import { NotificationsReadError } from '../application/errors.js'
import { NotificationsReader } from '../application/notifications.reader.js'
import type { Notification } from '../domain/notification.model.js'

const NotificationRow = Schema.Struct({
  id: NotificationId,
  kind: Schema.Literal(badgeEarnedNotification),
  payload: Schema.Struct({ badgeCode: BadgeCode }),
  createdAt: DateTimeUtc,
  readAt: Schema.NullOr(DateTimeUtc),
})

type NotificationRow = typeof NotificationRow.Type

const notificationFromRow = ({
  id,
  kind,
  payload,
  createdAt,
  readAt,
}: NotificationRow): Notification => ({
  id,
  kind,
  badgeCode: payload.badgeCode,
  createdAt,
  readAt: Option.fromNullOr(readAt),
})

const UnreadCountRow = Schema.Tuple([Schema.Struct({ unreadCount: UnreadNotificationCount })])

export const NotificationsReaderLive = Layer.effect(
  NotificationsReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const notificationsPage = makeCursorPaginator(
      sql,
      Schema.Struct({ createdAt: DateTimeUtc, id: NotificationId }),
      [
        ['createdAt', sql`created_at`, 'desc'],
        ['id', sql`id`, 'desc'],
      ],
    )

    return NotificationsReader.of({
      notifications: Effect.fn('NotificationsReader.notifications')(
        function* (userId, request) {
          const page = yield* notificationsPage(
            request,
            window =>
              sql`SELECT id,kind,payload,created_at,read_at FROM notifications
 WHERE user_id=${userId} AND ${window.after} ORDER BY ${window.orderBy} LIMIT ${window.limit}`.pipe(
                Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(NotificationRow))),
              ),
            row => ({ createdAt: row.createdAt, id: row.id }),
          )

          return { ...page, data: page.data.map(notificationFromRow) }
        },
        Effect.catchTags({
          SqlError: cause => Effect.fail(new NotificationsReadError({ cause })),
          SchemaError: cause => Effect.fail(new NotificationsReadError({ cause })),
        }),
      ),
      unreadCount: Effect.fn('NotificationsReader.unreadCount')(
        function* (userId) {
          const [{ unreadCount }] =
            yield* sql`SELECT count(*)::integer AS unread_count FROM notifications WHERE user_id=${userId} AND read_at IS NULL`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(UnreadCountRow)),
            )

          return unreadCount
        },
        Effect.mapError(cause => new NotificationsReadError({ cause })),
      ),
    })
  }),
)
