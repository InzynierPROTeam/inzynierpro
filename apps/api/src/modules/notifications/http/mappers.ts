import type { Notification as NotificationDto } from '@inzpro/api-contracts/modules/notifications/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { badgeEarnedNotification } from '@inzpro/domain/modules/notifications/notification'
import { Option } from 'effect'

import type { Notification } from '../domain/notification.model.js'

export const toNotificationDto = (notification: Notification): NotificationDto => {
  const common = {
    id: notification.id,
    createdAt: dateTimeUtcToUtcIsoDateTime(notification.createdAt),
    readAt: Option.getOrNull(Option.map(notification.readAt, dateTimeUtcToUtcIsoDateTime)),
  }

  return notification.kind === badgeEarnedNotification
    ? { kind: notification.kind, ...common, badge: { code: notification.badgeCode } }
    : {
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
}
