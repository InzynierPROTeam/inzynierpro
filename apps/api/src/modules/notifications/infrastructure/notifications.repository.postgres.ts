import type { UserId } from '@inzpro/domain/modules/identity/user'
import { reportResolvedNotification } from '@inzpro/domain/modules/notifications/notification'
import { Array as Arr, DateTime, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'

import { NotificationsWriteError } from '../application/errors.js'
import { NotificationsRepository } from '../application/notifications.repository.js'
import type { NewNotification } from '../domain/notification.model.js'

type NotificationInsert = {
  readonly userId: UserId
  readonly kind: NewNotification['kind']
  readonly payload: string
  readonly createdAt: string
}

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

          yield* sql`INSERT INTO notifications (user_id,kind,payload,created_at) VALUES (${userId},${notification.kind},${content}::jsonb,${created})`
        },
        Effect.mapError(cause => new NotificationsWriteError({ cause })),
      ),
      addToEach: Effect.fn('NotificationsRepository.addToEach')(
        function* (userIds, notification, createdAt) {
          const content = JSON.stringify(storedPayload(notification))
          const created = DateTime.formatIso(createdAt)

          const rows: ReadonlyArray<NotificationInsert> = userIds.map(userId => ({
            userId,
            kind: notification.kind,
            payload: content,
            createdAt: created,
          }))

          if (Arr.isReadonlyArrayNonEmpty(rows)) {
            yield* sql`INSERT INTO notifications ${sql.insert(rows)}`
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
    })
  }),
)
