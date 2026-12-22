import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { markAllNotificationsRead } from '../application/MarkAllNotificationsReadCommand.js'
import { markNotificationRead } from '../application/MarkNotificationReadCommand.js'
import { NotificationsReader } from '../application/NotificationsReader.js'
import { notificationNotFound } from './Errors.js'
import { toNotificationDto } from './Mappers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'Notifications', handlers =>
  handlers
    .handle('GetNotifications', ({ query }) =>
      Effect.flatMap(CurrentUser, user =>
        NotificationsReader.use(notificationsReader =>
          notificationsReader.notifications(user.id, query),
        ),
      ).pipe(
        Effect.map(page => mapCursorPage(page, toNotificationDto)),
        Effect.catchTags({ InvalidCursor: () => invalidCursor }),
      ),
    )
    .handle('GetUnreadNotificationCount', () =>
      Effect.flatMap(CurrentUser, user =>
        NotificationsReader.use(notificationsReader => notificationsReader.unreadCount(user.id)),
      ).pipe(Effect.map(unreadCount => ({ unreadCount }))),
    )
    .handle('MarkNotificationRead', ({ params }) =>
      Effect.flatMap(CurrentUser, user =>
        markNotificationRead(user.id, params.notificationId),
      ).pipe(
        Effect.map(unreadCount => ({ unreadCount })),
        Effect.catchTags({ NotificationNotFound: () => notificationNotFound }),
      ),
    )
    .handle('MarkAllNotificationsRead', () =>
      Effect.flatMap(CurrentUser, user => markAllNotificationsRead(user.id)).pipe(
        Effect.map(unreadCount => ({ unreadCount })),
      ),
    ),
)
