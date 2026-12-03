import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import type { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import type {
  badgeEarnedNotification,
  materialUpdateNotification,
  NotificationId,
  reportResolvedNotification,
} from '@inzpro/domain/modules/notifications/notification'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import type { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import type { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import type {
  appReportSubmission,
  EditorReply,
  questionReportSubmission,
  recalledQuestionSetSubmission,
  SubmissionResolution,
} from '@inzpro/domain/modules/submissions/submission'
import type { DateTime, Option } from 'effect'

export type NewBadgeEarnedNotification = {
  readonly kind: typeof badgeEarnedNotification
  readonly badgeCode: BadgeCode
}

export type NewMaterialUpdateNotification = {
  readonly kind: typeof materialUpdateNotification
  readonly materialUpdateId: MaterialUpdateId
  readonly qualificationPathId: QualificationPathId
  readonly updatedQuestionCount: QuestionCount
  readonly newQuestionCount: QuestionCount
  readonly withdrawnQuestionCount: QuestionCount
}

export type ResolvedSubmission = (
  | { readonly type: typeof questionReportSubmission; readonly id: QuestionReportId }
  | { readonly type: typeof recalledQuestionSetSubmission; readonly id: RecalledQuestionSetId }
  | { readonly type: typeof appReportSubmission; readonly id: AppReportId }
) & {
  readonly status: SubmissionResolution
  readonly editorReply: Option.Option<EditorReply>
}

export type NewReportResolvedNotification = {
  readonly kind: typeof reportResolvedNotification
  readonly submission: ResolvedSubmission
}

export type NewNotification =
  | NewBadgeEarnedNotification
  | NewMaterialUpdateNotification
  | NewReportResolvedNotification

export type Notification = NewNotification & {
  readonly id: NotificationId
  readonly createdAt: DateTime.Utc
  readonly readAt: Option.Option<DateTime.Utc>
}
