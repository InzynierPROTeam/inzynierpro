import { Array as Arr, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { NotificationRepository } from '../../application/ports/NotificationRepository.js'
import { NotificationContent } from '../../domain/Notification.js'
import { makeNotificationStatements } from './NotificationStatements.js'

const encodeContent = Schema.encodeEffect(NotificationContent)

export const layer = Layer.effect(
  NotificationRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeNotificationStatements(sql)

    return NotificationRepository.of({
      add: Effect.fn('SqlNotificationRepository.add')(function* (recipientIds, content, createdAt) {
        const { kind, ...payload } = yield* encodeContent(content)

        yield* statements.add(
          Arr.map(recipientIds, userId => ({ userId, kind, payload, createdAt })),
        )
      }, InfrastructureError.wrap('NotificationRepository')),
      markRead: Effect.fn('SqlNotificationRepository.markRead')(function* (
        userId,
        notificationId,
        readAt,
      ) {
        const marked = yield* statements.markRead({ userId, notificationId, readAt })

        return Option.map(marked, ({ unreadCount }) => unreadCount)
      }, InfrastructureError.wrap('NotificationRepository')),
      markAllRead: Effect.fn('SqlNotificationRepository.markAllRead')(function* (userId, readAt) {
        yield* statements.markAllRead({ userId, readAt })
      }, InfrastructureError.wrap('NotificationRepository')),
      deleteByRecipient: Effect.fn('SqlNotificationRepository.deleteByRecipient')(function* (
        userId,
      ) {
        yield* statements.deleteByRecipient(userId)
      }, InfrastructureError.wrap('NotificationRepository')),
    })
  }),
)
