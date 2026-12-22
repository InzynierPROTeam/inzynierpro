import { reportResolvedNotification } from '@inzpro/domain/modules/notifications/notification'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { NotificationsRepository } from '../application/NotificationsRepository.js'
import type { NewNotification } from '../domain/NotificationModel.js'
import { makeNotificationStatements } from './NotificationsStatements.js'

const storedPayload = (notification: NewNotification) => {
  if (notification.kind === reportResolvedNotification) {
    const { editorReply, ...submission } = notification.submission

    return { submission: { ...submission, editorReply: Option.getOrNull(editorReply) } }
  }

  const { kind: _kind, ...payload } = notification

  return payload
}

export const layer = Layer.effect(
  NotificationsRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeNotificationStatements(sql)

    return NotificationsRepository.of({
      add: Effect.fn('NotificationsRepository.add')(function* (userId, notification, createdAt) {
        yield* statements.add({
          userId,
          kind: notification.kind,
          payload: storedPayload(notification),
          createdAt,
        })
      }, InfrastructureError.wrap('NotificationsRepository')),
      addToEach: Effect.fn('NotificationsRepository.addToEach')(function* (
        userIds,
        notification,
        createdAt,
      ) {
        if (Arr.isReadonlyArrayNonEmpty(userIds)) {
          yield* statements.addToEach({
            userIds,
            kind: notification.kind,
            payload: storedPayload(notification),
            createdAt,
          })
        }
      }, InfrastructureError.wrap('NotificationsRepository')),
      markRead: Effect.fn('NotificationsRepository.markRead')(function* (
        userId,
        notificationId,
        readAt,
      ) {
        const marked = yield* statements.markRead({ userId, notificationId, readAt })

        return Option.isSome(marked)
      }, InfrastructureError.wrap('NotificationsRepository')),
      markAllRead: Effect.fn('NotificationsRepository.markAllRead')(function* (userId, readAt) {
        yield* statements.markAllRead({ userId, readAt })
      }, InfrastructureError.wrap('NotificationsRepository')),
      deleteAccountNotifications: Effect.fn('NotificationsRepository.deleteAccountNotifications')(
        function* (userId) {
          yield* statements.deleteAccountNotifications(userId)
        },
        InfrastructureError.wrap('NotificationsRepository'),
      ),
    })
  }),
)
