import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Layer } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~api/lib/cursor-pagination.js'
import { invalidCursor } from '~api/lib/invalid-cursor.js'
import { accountReadLimit, accountWriteLimit, limitByUser } from '~api/lib/rate-limit.js'

import { markAllNotificationsRead } from '../application/mark-all-notifications-read.command.js'
import { markNotificationRead } from '../application/mark-notification-read.command.js'
import { NotificationsReader } from '../application/notifications.reader.js'
import { NotificationsReaderLive } from '../infrastructure/notifications.reader.postgres.js'
import { NotificationsRepositoryLive } from '../infrastructure/notifications.repository.postgres.js'
import { failNotificationsRead, failNotificationsWrite, notificationNotFound } from './errors.js'
import { toNotificationDto } from './mappers.js'

export const NotificationsLive = HttpApiBuilder.group(Api, 'Notifications', handlers =>
  handlers
    .handle('GetNotifications', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            NotificationsReader.use(notificationsReader =>
              notificationsReader.notifications(user.id, query),
            ),
          ),
        ),
        Effect.map(page => mapCursorPage(page, toNotificationDto)),
        Effect.catchTags({
          NotificationsReadError: failNotificationsRead,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('GetUnreadNotificationCount', () =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            NotificationsReader.use(notificationsReader =>
              notificationsReader.unreadCount(user.id),
            ),
          ),
        ),
        Effect.map(unreadCount => ({ unreadCount })),
        Effect.catchTags({ NotificationsReadError: failNotificationsRead }),
      ),
    )
    .handle('MarkNotificationRead', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user => markNotificationRead(user.id, params.notificationId)),
        ),
        Effect.map(unreadCount => ({ unreadCount })),
        Effect.catchTags({
          NotificationsReadError: failNotificationsRead,
          NotificationsWriteError: failNotificationsWrite,
          NotificationNotFound: () => notificationNotFound,
        }),
      ),
    )
    .handle('MarkAllNotificationsRead', () =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(Effect.flatMap(CurrentUser, user => markAllNotificationsRead(user.id))),
        Effect.map(unreadCount => ({ unreadCount })),
        Effect.catchTags({
          NotificationsReadError: failNotificationsRead,
          NotificationsWriteError: failNotificationsWrite,
        }),
      ),
    ),
)

export const NotificationsRequestServices = Layer.mergeAll(
  NotificationsReaderLive,
  NotificationsRepositoryLive,
)
