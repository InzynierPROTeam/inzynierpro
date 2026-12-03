import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import {
  badgeEarnedNotification,
  materialUpdateNotification,
  NotificationId,
  UnreadNotificationCount,
} from '@inzpro/domain/modules/notifications/notification'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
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

export const Notification = Schema.Union([BadgeEarnedNotification, MaterialUpdateNotification])

export type Notification = typeof Notification.Type

export const NotificationsResponse = CursorPaginatedResponse(Notification)

export type NotificationsResponse = typeof NotificationsResponse.Type

export const UnreadNotificationCountResponse = Schema.Struct({
  unreadCount: UnreadNotificationCount,
})

export type UnreadNotificationCountResponse = typeof UnreadNotificationCountResponse.Type
