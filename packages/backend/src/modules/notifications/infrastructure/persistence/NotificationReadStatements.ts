import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  NotificationId,
  UnreadNotificationCount,
} from '@inzpro/domain/modules/notifications/notification'
import { Schema, SchemaGetter } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { notifications } from '~backend/database/tables/notifications.js'
import { cursorQuery, type KeysetWindow } from '~backend/runtime/database/CursorPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

import { Notification } from '../../domain/Notification.js'

const notification = Table.select({
  ...notifications.pick('id', 'kind', 'payload', 'createdAt', 'readAt'),
  isRead: Table.expression(Schema.Boolean)`${notifications.readAt} IS NOT NULL`,
})

const NotificationRecord = notification.Result.pipe(
  Schema.decodeTo(Schema.Unknown, {
    decode: SchemaGetter.transform(({ kind, payload, ...record }) => ({
      ...record,
      content: { ...payload, kind },
    })),
    encode: SchemaGetter.forbidden(() => 'Notification rows are only read.'),
  }),
  Schema.decodeTo(Schema.Struct({ ...Notification.fields, isRead: Schema.Boolean })),
)

const unreadTotal = Table.select({
  unreadCount: Table.expression(UnreadNotificationCount)`COUNT(*)::integer`,
})

export const makeNotificationReadStatements = (sql: SqlClient.SqlClient) => {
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
  }
}
