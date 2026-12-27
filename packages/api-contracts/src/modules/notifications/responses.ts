import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import {
  badgeEarnedNotification,
  examDateChangeNotification,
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
import { CursorPaginatedResponse } from '~api-contracts/utils/pagination.js'

export const BadgeEarnedNotification = Schema.Struct({
  kind: Schema.Literal(badgeEarnedNotification),
  id: NotificationId,
  badge: Schema.Struct({ code: BadgeCode }),
  createdAt: UtcIsoDateTime,
  readAt: Schema.NullOr(UtcIsoDateTime),
})

export type BadgeEarnedNotification = typeof BadgeEarnedNotification.Type

export const MaterialUpdateNotification = Schema.Struct({
  kind: Schema.Literal(materialUpdateNotification),
  id: NotificationId,
  materialUpdate: Schema.Struct({
    id: MaterialUpdateId,
    qualificationPathId: QualificationPathId,
    updatedQuestionCount: QuestionCount,
    newQuestionCount: QuestionCount,
    withdrawnQuestionCount: QuestionCount,
  }),
  createdAt: UtcIsoDateTime,
  readAt: Schema.NullOr(UtcIsoDateTime),
})

export type MaterialUpdateNotification = typeof MaterialUpdateNotification.Type

const submissionResolutionFields = {
  status: SubmissionResolution,
  editorReply: Schema.NullOr(EditorReply),
}

export const ResolvedSubmission = Schema.Union([
  Schema.Struct({
    type: Schema.Literal(questionReportSubmission),
    id: QuestionReportId,
    ...submissionResolutionFields,
  }),
  Schema.Struct({
    type: Schema.Literal(recalledQuestionSetSubmission),
    id: RecalledQuestionSetId,
    ...submissionResolutionFields,
  }),
  Schema.Struct({
    type: Schema.Literal(appReportSubmission),
    id: AppReportId,
    ...submissionResolutionFields,
  }),
])

export type ResolvedSubmission = typeof ResolvedSubmission.Type

export const ReportResolvedNotification = Schema.Struct({
  kind: Schema.Literal(reportResolvedNotification),
  id: NotificationId,
  // CONTRACT: Status and editor reply as of the resolution that raised this notification.
  submission: ResolvedSubmission,
  createdAt: UtcIsoDateTime,
  readAt: Schema.NullOr(UtcIsoDateTime),
})

export type ReportResolvedNotification = typeof ReportResolvedNotification.Type

export const ExamDateChangeNotification = Schema.Struct({
  kind: Schema.Literal(examDateChangeNotification),
  id: NotificationId,
  // CONTRACT: Written date and confirmation as of the change that raised this notification.
  examDate: Schema.Struct({
    examSessionId: ExamSessionId,
    sessionName: Schema.NonEmptyString,
    qualificationPathId: QualificationPathId,
    writtenAt: UtcIsoDateTime,
    isConfirmed: Schema.Boolean,
  }),
  createdAt: UtcIsoDateTime,
  readAt: Schema.NullOr(UtcIsoDateTime),
})

export type ExamDateChangeNotification = typeof ExamDateChangeNotification.Type

export const Notification = Schema.Union([
  BadgeEarnedNotification,
  MaterialUpdateNotification,
  ReportResolvedNotification,
  ExamDateChangeNotification,
])

export type Notification = typeof Notification.Type

export const NotificationsResponse = CursorPaginatedResponse(Notification)

export type NotificationsResponse = typeof NotificationsResponse.Type

export const UnreadNotificationCountResponse = Schema.Struct({
  unreadCount: UnreadNotificationCount,
})

export type UnreadNotificationCountResponse = typeof UnreadNotificationCountResponse.Type
