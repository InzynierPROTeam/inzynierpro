import type { Notification as NotificationDto } from '@inzpro/api-contracts/modules/notifications/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import {
  badgeEarnedNotification,
  materialUpdateNotification,
  reportResolvedNotification,
} from '@inzpro/domain/modules/notifications/notification'
import { Option } from 'effect'

import type { Notification } from '../domain/notification.model.js'

export const toNotificationDto = (notification: Notification): NotificationDto => {
  const common = {
    id: notification.id,
    createdAt: dateTimeUtcToUtcIsoDateTime(notification.createdAt),
    readAt: Option.getOrNull(Option.map(notification.readAt, dateTimeUtcToUtcIsoDateTime)),
  }

  switch (notification.kind) {
    case badgeEarnedNotification:
      return { kind: notification.kind, ...common, badge: { code: notification.badgeCode } }
    case materialUpdateNotification:
      return {
        kind: notification.kind,
        ...common,
        materialUpdate: {
          id: notification.materialUpdateId,
          qualificationPathId: notification.qualificationPathId,
          updatedQuestionCount: notification.updatedQuestionCount,
          newQuestionCount: notification.newQuestionCount,
          withdrawnQuestionCount: notification.withdrawnQuestionCount,
        },
      }
    case reportResolvedNotification:
      return {
        kind: notification.kind,
        ...common,
        submission: {
          ...notification.submission,
          editorReply: Option.getOrNull(notification.submission.editorReply),
        },
      }
  }
}
