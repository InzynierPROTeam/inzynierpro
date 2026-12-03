import type { UserId } from '@inzpro/domain/modules/identity/user'
import { reportResolvedNotification } from '@inzpro/domain/modules/notifications/notification'
import { type DateTime, Effect } from 'effect'

import type { ResolvedSubmission } from '../domain/notification.model.js'
import { NotificationsRepository } from './notifications.repository.js'

export const notifyReportResolved = Effect.fn('Notifications.notifyReportResolved')(function* (
  authorId: UserId,
  submission: ResolvedSubmission,
  resolvedAt: DateTime.Utc,
) {
  const notificationsRepository = yield* NotificationsRepository

  yield* notificationsRepository.add(
    authorId,
    { kind: reportResolvedNotification, submission },
    resolvedAt,
  )
})
