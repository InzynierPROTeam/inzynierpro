import type { Notification as NotificationResponse } from '@inzpro/api-contracts/modules/notifications/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import {
  badgeEarnedNotification,
  examDateChangeNotification,
  materialUpdateNotification,
  reportResolvedNotification,
} from '@inzpro/domain/modules/notifications/notification'
import { Option } from 'effect'

import { NotificationContent, type Notification } from '../domain/Notification.js'

export const toResponse = ({
  id,
  content,
  createdAt,
  readAt,
}: Notification): NotificationResponse => {
  const common = {
    id,
    createdAt: dateTimeUtcToUtcIsoDateTime(createdAt),
    readAt: Option.getOrNull(Option.map(readAt, dateTimeUtcToUtcIsoDateTime)),
  }

  return NotificationContent.match(content, {
    [badgeEarnedNotification]: ({ kind, badgeCode }) => ({
      ...common,
      kind,
      badge: { code: badgeCode },
    }),
    [materialUpdateNotification]: ({ kind, materialUpdateId, ...materialUpdate }) => ({
      ...common,
      kind,
      materialUpdate: { id: materialUpdateId, ...materialUpdate },
    }),
    [reportResolvedNotification]: ({ kind, submission }) => ({
      ...common,
      kind,
      submission: { ...submission, editorReply: Option.getOrNull(submission.editorReply) },
    }),
    [examDateChangeNotification]: ({ kind, writtenAt, ...examDate }) => ({
      ...common,
      kind,
      examDate: { ...examDate, writtenAt: dateTimeUtcToUtcIsoDateTime(writtenAt) },
    }),
  })
}
