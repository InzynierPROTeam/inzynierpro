import { DateTimeUtc } from '@inzpro/domain/common/date-time'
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

const resolutionFields = {
  status: SubmissionResolution,
  editorReply: Schema.OptionFromNullOr(EditorReply),
}

const ResolvedSubmission = Schema.Union([
  Schema.Struct({
    type: Schema.Literal(questionReportSubmission),
    id: QuestionReportId,
    ...resolutionFields,
  }),
  Schema.Struct({
    type: Schema.Literal(recalledQuestionSetSubmission),
    id: RecalledQuestionSetId,
    ...resolutionFields,
  }),
  Schema.Struct({
    type: Schema.Literal(appReportSubmission),
    id: AppReportId,
    ...resolutionFields,
  }),
])

export const NotificationContent = Schema.Union([
  Schema.Struct({ kind: Schema.Literal(badgeEarnedNotification), badgeCode: BadgeCode }),
  Schema.Struct({
    kind: Schema.Literal(materialUpdateNotification),
    materialUpdateId: MaterialUpdateId,
    qualificationPathId: QualificationPathId,
    updatedQuestionCount: QuestionCount,
    newQuestionCount: QuestionCount,
    withdrawnQuestionCount: QuestionCount,
  }),
  Schema.Struct({
    kind: Schema.Literal(reportResolvedNotification),
    submission: ResolvedSubmission,
  }),
  Schema.Struct({
    kind: Schema.Literal(examDateChangeNotification),
    examSessionId: ExamSessionId,
    sessionName: Schema.NonEmptyString,
    qualificationPathId: QualificationPathId,
    writtenAt: DateTimeUtc,
    isConfirmed: Schema.Boolean,
  }),
]).pipe(Schema.toTaggedUnion('kind'))

export type NotificationContent = typeof NotificationContent.Type

export const Notification = Schema.Struct({
  id: NotificationId,
  content: NotificationContent,
  createdAt: Schema.DateTimeUtc,
  readAt: Schema.Option(Schema.DateTimeUtc),
})

export type Notification = typeof Notification.Type
