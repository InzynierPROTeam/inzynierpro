import { reportResolvedNotification } from '@inzpro/domain/modules/notifications/notification'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'

import { toNotificationsWriteError } from '../application/errors.js'
import { NotificationsRepository } from '../application/notifications.repository.js'
import type { NewNotification } from '../domain/notification.model.js'
import { makeNotificationStatements } from './notifications.statements.postgres.js'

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
    const statements = makeNotificationStatements(sql)

    return NotificationsRepository.of({
      add: Effect.fn('NotificationsRepository.add')(function* (userId, notification, createdAt) {
        yield* statements.add({
          userId,
          kind: notification.kind,
          payload: storedPayload(notification),
          createdAt,
        })
      }, toNotificationsWriteError),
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
      }, toNotificationsWriteError),
      markRead: Effect.fn('NotificationsRepository.markRead')(function* (
        userId,
        notificationId,
        readAt,
      ) {
        const marked = yield* statements.markRead({ userId, notificationId, readAt })

        return Option.isSome(marked)
      }, toNotificationsWriteError),
      markAllRead: Effect.fn('NotificationsRepository.markAllRead')(function* (userId, readAt) {
        yield* statements.markAllRead({ userId, readAt })
      }, toNotificationsWriteError),
      deleteAccountNotifications: Effect.fn('NotificationsRepository.deleteAccountNotifications')(
        function* (userId) {
          yield* statements.deleteAccountNotifications(userId)
        },
        toNotificationsWriteError,
      ),
    })
  }),
)
