import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import {
  badgeEarnedNotification,
  materialUpdateNotification,
  NotificationId,
  reportResolvedNotification,
  unreadNotificationPriority,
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
import { Effect, Layer, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { type KeysetWindow, makeCursorPaginator } from '~api/lib/cursor-pagination.js'

import { NotificationsReadError } from '../application/errors.js'
import { NotificationsReader } from '../application/notifications.reader.js'
import type { Notification } from '../domain/notification.model.js'

const notificationColumns = {
  id: NotificationId,
  createdAt: DateTimeUtc,
  readAt: Schema.NullOr(DateTimeUtc),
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

const NotificationRow = Schema.Union([BadgeEarnedRow, MaterialUpdateRow, ReportResolvedRow])

type NotificationRow = typeof NotificationRow.Type

const notificationFromRow = (row: NotificationRow): Notification => {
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

const UnreadCountRow = Schema.Tuple([Schema.Struct({ unreadCount: UnreadNotificationCount })])

export const NotificationsReaderLive = Layer.effect(
  NotificationsReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const newestFirstPage = makeCursorPaginator(
      sql,
      Schema.Struct({ createdAt: DateTimeUtc, id: NotificationId }),
      [
        ['createdAt', sql`created_at`, 'desc'],
        ['id', sql`id`, 'desc'],
      ],
    )

    const unreadFirstPage = makeCursorPaginator(
      sql,
      Schema.Struct({ isRead: Schema.Int, createdAt: DateTimeUtc, id: NotificationId }),
      [
        ['isRead', sql`(read_at IS NOT NULL)::int`, 'asc'],
        ['createdAt', sql`created_at`, 'desc'],
        ['id', sql`id`, 'desc'],
      ],
    )

    return NotificationsReader.of({
      notifications: Effect.fn('NotificationsReader.notifications')(
        function* (userId, request) {
          const selectNotifications = (window: KeysetWindow) =>
            sql`SELECT id,kind,payload,created_at,read_at FROM notifications
 WHERE user_id=${userId} AND ${window.after} ORDER BY ${window.orderBy} LIMIT ${window.limit}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(NotificationRow))),
            )

          const page = yield* request.priority === unreadNotificationPriority
            ? unreadFirstPage(request, selectNotifications, row => ({
                isRead: row.readAt === null ? 0 : 1,
                createdAt: row.createdAt,
                id: row.id,
              }))
            : newestFirstPage(request, selectNotifications, row => ({
                createdAt: row.createdAt,
                id: row.id,
              }))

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
