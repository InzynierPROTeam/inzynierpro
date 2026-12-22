import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import {
  badgeEarnedNotification,
  materialUpdateNotification,
  NotificationId,
  reportResolvedNotification,
  UnreadNotificationCount,
} from '@inzpro/domain/modules/notifications/notification'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import {
  appReportSubmission,
  EditorReply,
  questionReportSubmission,
  recalledQuestionSetSubmission,
  SubmissionResolution,
} from '@inzpro/domain/modules/submissions/submission'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import { users } from '~backend/database/tables/identity.js'
import { notifications } from '~backend/database/tables/notifications.js'
import { cursorQuery, type KeysetWindow } from '~backend/database/CursorPagination.js'

const notificationColumns = {
  id: NotificationId,
  createdAt: DateTimeUtc,
  readAt: Schema.NullOr(DateTimeUtc),
  isRead: Schema.Int,
}

const BadgeEarnedRow = Schema.Struct({
  ...notificationColumns,
  kind: Schema.Literal(badgeEarnedNotification),
  payload: Schema.Struct({ badgeCode: BadgeCode }),
})

const MaterialUpdateRow = Schema.Struct({
  ...notificationColumns,
  kind: Schema.Literal(materialUpdateNotification),
  payload: Schema.Struct({
    materialUpdateId: MaterialUpdateId,
    qualificationPathId: QualificationPathId,
    updatedQuestionCount: QuestionCount,
    newQuestionCount: QuestionCount,
    withdrawnQuestionCount: QuestionCount,
  }),
})

const resolutionColumns = {
  status: SubmissionResolution,
  editorReply: Schema.OptionFromNullOr(EditorReply),
}

const ReportResolvedRow = Schema.Struct({
  ...notificationColumns,
  kind: Schema.Literal(reportResolvedNotification),
  payload: Schema.Struct({
    submission: Schema.Union([
      Schema.Struct({
        type: Schema.Literal(questionReportSubmission),
        id: QuestionReportId,
        ...resolutionColumns,
      }),
      Schema.Struct({
        type: Schema.Literal(recalledQuestionSetSubmission),
        id: RecalledQuestionSetId,
        ...resolutionColumns,
      }),
      Schema.Struct({
        type: Schema.Literal(appReportSubmission),
        id: AppReportId,
        ...resolutionColumns,
      }),
    ]),
  }),
})

export const NotificationRow = Schema.Union([BadgeEarnedRow, MaterialUpdateRow, ReportResolvedRow])

const notificationRecord = Table.select(
  notifications.pick('id', 'kind', 'payload', 'createdAt', 'readAt'),
)

const unreadTotal = Table.select({
  unreadCount: Table.expression(UnreadNotificationCount)`COUNT(*)::integer`,
})

const markedNotification = Table.select(notifications.pick('id'))

const newNotification = notifications.insertSchema('kind', 'payload', 'createdAt')

export const makeNotificationStatements = (sql: SqlClient.SqlClient) => {
  const readRank = sql`(${notifications.readAt} IS NOT NULL)::int`

  const notificationPage = {
    Request: Schema.Struct({ userId: UserId }),
    Result: NotificationRow,
    rows: ({ userId }: { readonly userId: string }, window: KeysetWindow) => sql`
      SELECT ${notificationRecord.columns}, ${readRank} AS is_read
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
      key: Schema.Struct({ isRead: Schema.Int, createdAt: DateTimeUtc, id: NotificationId }),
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
      Request: Schema.Struct({ userId: UserId, ...newNotification.fields }),
      execute: ({ userId, kind, payload, createdAt }) => sql`
      INSERT INTO ${notifications} (${Table.names(
        notifications.userId,
        notifications.kind,
        notifications.payload,
        notifications.createdAt,
      )})
      SELECT ${users.id}, ${kind}, ${payload}::jsonb, ${createdAt}
      FROM ${users}
      WHERE ${users.id} = ${userId}
        AND ${users.deletionRequestedAt} IS NULL
    `,
    }),
    addToEach: SqlSchema.void({
      Request: Schema.Struct({ userIds: Schema.Array(UserId), ...newNotification.fields }),
      execute: ({ userIds, kind, payload, createdAt }) => sql`
      INSERT INTO ${notifications} (${Table.names(
        notifications.userId,
        notifications.kind,
        notifications.payload,
        notifications.createdAt,
      )})
      SELECT ${users.id}, ${kind}, ${payload}::jsonb, ${createdAt}
      FROM ${users}
      WHERE ${users.id} IN ${sql.in(userIds)}
        AND ${users.deletionRequestedAt} IS NULL
    `,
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
    deleteAccountNotifications: SqlSchema.void({
      Request: UserId,
      execute: userId => sql`
      DELETE FROM ${notifications}
      WHERE ${notifications.userId} = ${userId}
    `,
    }),
  }
}
