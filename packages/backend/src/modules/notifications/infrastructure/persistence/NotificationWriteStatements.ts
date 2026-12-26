import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { NotificationId } from '@inzpro/domain/modules/notifications/notification'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { notifications } from '~backend/database/tables/notifications.js'
import * as Table from '~backend/runtime/database/Table.js'

const markedNotification = Table.select(notifications.pick('id'))

const newNotification = notifications.insertSchema('userId', 'kind', 'payload', 'createdAt')

export const makeNotificationWriteStatements = (sql: SqlClient.SqlClient) => ({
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
    Result: markedNotification.Result,
    execute: ({ userId, notificationId, readAt }) => sql`
      UPDATE ${notifications}
      SET ${Table.names(notifications.readAt)} = COALESCE(${notifications.readAt}, ${readAt})
      WHERE ${notifications.id} = ${notificationId}
        AND ${notifications.userId} = ${userId}
      RETURNING ${markedNotification.columns}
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
})
