import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import type { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import type {
  badgeEarnedNotification,
  materialUpdateNotification,
  NotificationId,
} from '@inzpro/domain/modules/notifications/notification'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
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

export type NewNotification = NewBadgeEarnedNotification | NewMaterialUpdateNotification

export type Notification = NewNotification & {
  readonly id: NotificationId
  readonly createdAt: DateTime.Utc
  readonly readAt: Option.Option<DateTime.Utc>
}
