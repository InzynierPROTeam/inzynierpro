import { Array as Arr, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { NotificationRepository } from '../../application/ports/NotificationRepository.js'
import { NotificationContent } from '../../domain/Notification.js'
import { makeNotificationWriteStatements } from './NotificationWriteStatements.js'

export const layer = Layer.effect(
  NotificationRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeNotificationWriteStatements(sql)

    return NotificationRepository.of({
      add: Effect.fn('Notifications.SqlNotificationRepository.add')(function* (
        recipientIds,
        content,
        createdAt,
      ) {
        const { kind, ...payload } = yield* Schema.encodeEffect(NotificationContent)(content)

        yield* statements.add(
          Arr.map(recipientIds, userId => ({ userId, kind, payload, createdAt })),
        )
      }, InfrastructureError.wrap('NotificationRepository')),
      markRead: Effect.fn('Notifications.SqlNotificationRepository.markRead')(function* (
        userId,
        notificationId,
        readAt,
      ) {
        const marked = yield* statements.markRead({ userId, notificationId, readAt })

        return Option.isSome(marked)
      }, InfrastructureError.wrap('NotificationRepository')),
      markAllRead: Effect.fn('Notifications.SqlNotificationRepository.markAllRead')(function* (
        userId,
        readAt,
      ) {
        yield* statements.markAllRead({ userId, readAt })
      }, InfrastructureError.wrap('NotificationRepository')),
      deleteByRecipient: Effect.fn('Notifications.SqlNotificationRepository.deleteByRecipient')(
        function* (userId) {
          yield* statements.deleteByRecipient(userId)
        },
        InfrastructureError.wrap('NotificationRepository'),
      ),
    })
  }),
)
