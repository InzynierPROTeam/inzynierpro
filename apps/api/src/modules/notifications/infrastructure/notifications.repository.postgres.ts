import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Array as Arr, DateTime, Effect, Layer } from 'effect'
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

export const NotificationsRepositoryLive = Layer.effect(
  NotificationsRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    return NotificationsRepository.of({
      add: Effect.fn('NotificationsRepository.add')(
        function* (userId, { kind, ...payload }, createdAt) {
          const content = JSON.stringify(payload)
          const created = DateTime.formatIso(createdAt)

          yield* sql`INSERT INTO notifications (user_id,kind,payload,created_at) VALUES (${userId},${kind},${content}::jsonb,${created})`
        },
        Effect.mapError(cause => new NotificationsWriteError({ cause })),
      ),
      addToEach: Effect.fn('NotificationsRepository.addToEach')(
        function* (userIds, { kind, ...payload }, createdAt) {
          const content = JSON.stringify(payload)
          const created = DateTime.formatIso(createdAt)

          const rows: ReadonlyArray<NotificationInsert> = userIds.map(userId => ({
            userId,
            kind,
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
