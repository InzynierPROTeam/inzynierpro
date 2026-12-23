import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  NotificationId,
  UnreadNotificationCount,
} from '@inzpro/domain/modules/notifications/notification'
import { Schema, SchemaGetter } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { cursorQuery, type KeysetWindow } from '~backend/database/CursorPagination.js'
import * as Table from '~backend/database/Table.js'
import { notifications } from '~backend/database/tables/notifications.js'

import { Notification } from '../../domain/Notification.js'

const notification = Table.select({
  ...notifications.pick('id', 'kind', 'payload', 'createdAt', 'readAt'),
  isRead: Table.expression(Schema.Boolean)`${notifications.readAt} IS NOT NULL`,
})

const NotificationRecord = notification.Result.pipe(
  Schema.decodeTo(Schema.Struct({ ...Notification.fields, isRead: Schema.Boolean }), {
    decode: SchemaGetter.transform(({ kind, payload, ...record }) => ({
      ...record,
      content: { ...payload, kind },
    })),
    encode: SchemaGetter.forbidden(() => 'Notification rows are only read.'),
  }),
)

const unreadTotal = Table.select({
  unreadCount: Table.expression(UnreadNotificationCount)`COUNT(*)::integer`,
})

const newNotification = notifications.insertSchema('userId', 'kind', 'payload', 'createdAt')

export const makeNotificationStatements = (sql: SqlClient.SqlClient) => {
  const readRank = sql`(${notifications.readAt} IS NOT NULL)`

  const notificationPage = {
    Request: Schema.Struct({ userId: UserId }),
    Result: NotificationRecord,
    rows: ({ userId }: { readonly userId: string }, window: KeysetWindow) => sql`
      SELECT ${notification.columns}
      FROM ${notifications}
      WHERE ${notifications.userId} = ${userId}
        AND ${window.after}
      ORDER BY ${window.orderBy}
      LIMIT ${window.limit}
    `,
  }

  return {
    paginateNewestFirst: cursorQuery(sql, {
      ...notificationPage,
      key: Schema.Struct({ createdAt: DateTimeUtc, id: NotificationId }),
      order: [
        ['createdAt', notifications.createdAt, 'desc'],
        ['id', notifications.id, 'desc'],
      ],
    }),
    paginateUnreadFirst: cursorQuery(sql, {
      ...notificationPage,
      key: Schema.Struct({ isRead: Schema.Boolean, createdAt: DateTimeUtc, id: NotificationId }),
      order: [
        ['isRead', readRank, 'asc'],
        ['createdAt', notifications.createdAt, 'desc'],
        ['id', notifications.id, 'desc'],
      ],
    }),
    countUnread: SqlSchema.findOne({
      Request: UserId,
      Result: unreadTotal.Result,
      execute: userId => sql`
        SELECT ${unreadTotal.columns}
        FROM ${notifications}
        WHERE ${notifications.userId} = ${userId}
          AND ${notifications.readAt} IS NULL
      `,
    }),
    add: SqlSchema.void({
      Request: Schema.NonEmptyArray(newNotification),
      execute: rows => sql`INSERT INTO ${notifications} ${sql.insert(rows)}`,
    }),
    markRead: SqlSchema.findOneOption({
      Request: Schema.Struct({
        userId: UserId,
        notificationId: NotificationId,
        readAt: DateTimeUtc,
      }),
      Result: unreadTotal.Result,
      execute: ({ userId, notificationId, readAt }) => sql`
        WITH marked AS (
          UPDATE ${notifications}
          SET ${Table.names(notifications.readAt)} = COALESCE(${notifications.readAt}, ${readAt})
          WHERE ${notifications.id} = ${notificationId}
            AND ${notifications.userId} = ${userId}
          RETURNING ${notifications.id}
        )
        SELECT (
          SELECT COUNT(*)::integer
          FROM ${notifications}
          WHERE ${notifications.userId} = ${userId}
            AND ${notifications.readAt} IS NULL
            AND ${notifications.id} <> marked.id
        ) AS unread_count
        FROM marked
      `,
    }),
    markAllRead: SqlSchema.void({
      Request: Schema.Struct({ userId: UserId, readAt: DateTimeUtc }),
      execute: ({ userId, readAt }) => sql`
        UPDATE ${notifications}
        SET ${Table.names(notifications.readAt)} = ${readAt}
        WHERE ${notifications.userId} = ${userId}
          AND ${notifications.readAt} IS NULL
      `,
    }),
    deleteByRecipient: SqlSchema.void({
      Request: UserId,
      execute: userId => sql`
        DELETE FROM ${notifications}
        WHERE ${notifications.userId} = ${userId}
      `,
    }),
  }
}
