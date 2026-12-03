import { reportResolvedNotification } from '@inzpro/domain/modules/notifications/notification'
import { Array as Arr, DateTime, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'

import { NotificationsWriteError } from '../application/errors.js'
import { NotificationsRepository } from '../application/notifications.repository.js'
import type { NewNotification } from '../domain/notification.model.js'

const storedPayload = (notification: NewNotification) => {
  if (notification.kind === reportResolvedNotification) {
    const { editorReply, ...submission } = notification.submission

    return { submission: { ...submission, editorReply: Option.getOrNull(editorReply) } }
  }

  const { kind: _kind, ...payload } = notification

  return payload
}

export const NotificationsRepositoryLive = Layer.effect(
  NotificationsRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    return NotificationsRepository.of({
      add: Effect.fn('NotificationsRepository.add')(
        function* (userId, notification, createdAt) {
          const content = JSON.stringify(storedPayload(notification))
          const created = DateTime.formatIso(createdAt)

          yield* sql`INSERT INTO notifications (user_id,kind,payload,created_at)
 SELECT id,${notification.kind},${content}::jsonb,${created} FROM users WHERE id=${userId} AND deletion_requested_at IS NULL`
        },
        Effect.mapError(cause => new NotificationsWriteError({ cause })),
      ),
      addToEach: Effect.fn('NotificationsRepository.addToEach')(
        function* (userIds, notification, createdAt) {
          const content = JSON.stringify(storedPayload(notification))
          const created = DateTime.formatIso(createdAt)

          if (Arr.isReadonlyArrayNonEmpty(userIds)) {
            yield* sql`INSERT INTO notifications (user_id,kind,payload,created_at)
 SELECT id,${notification.kind},${content}::jsonb,${created} FROM users WHERE id IN ${sql.in(userIds)} AND deletion_requested_at IS NULL`
          }
        },
        Effect.mapError(cause => new NotificationsWriteError({ cause })),
      ),
      markRead: Effect.fn('NotificationsRepository.markRead')(
        function* (userId, notificationId, readAt) {
          const read = DateTime.formatIso(readAt)

          const rows =
            yield* sql`UPDATE notifications SET read_at=COALESCE(read_at,${read}) WHERE id=${notificationId} AND user_id=${userId} RETURNING id`

          return rows.length > 0
        },
        Effect.mapError(cause => new NotificationsWriteError({ cause })),
      ),
      markAllRead: Effect.fn('NotificationsRepository.markAllRead')(
        function* (userId, readAt) {
          const read = DateTime.formatIso(readAt)

          yield* sql`UPDATE notifications SET read_at=${read} WHERE user_id=${userId} AND read_at IS NULL`
        },
        Effect.mapError(cause => new NotificationsWriteError({ cause })),
      ),
      deleteAccountNotifications: Effect.fn('NotificationsRepository.deleteAccountNotifications')(
        function* (userId) {
          yield* sql`DELETE FROM notifications WHERE user_id=${userId}`
        },
        Effect.mapError(cause => new NotificationsWriteError({ cause })),
      ),
    })
  }),
)
