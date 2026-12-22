import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import {
  accountReadLimit,
  accountWriteLimit,
  limitByUser,
} from '~backend/runtime/http/RateLimit.js'

import { markAllNotificationsRead } from '../application/MarkAllNotificationsReadCommand.js'
import { markNotificationRead } from '../application/MarkNotificationReadCommand.js'
import { NotificationsReader } from '../application/NotificationsReader.js'
import { failNotificationsRead, failNotificationsWrite, notificationNotFound } from './Errors.js'
import { toNotificationDto } from './Mappers.js'

export const layer = HttpApiBuilder.group(Api, 'Notifications', handlers =>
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
