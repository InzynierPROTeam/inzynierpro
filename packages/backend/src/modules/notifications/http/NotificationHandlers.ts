import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { NotificationNotFound } from '@inzpro/api-contracts/modules/notifications/errors'
import type { UnreadNotificationCount } from '@inzpro/domain/modules/notifications/notification'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as MarkAllNotificationsReadCommand from '../application/MarkAllNotificationsReadCommand.js'
import * as MarkNotificationReadCommand from '../application/MarkNotificationReadCommand.js'
import { NotificationReader } from '../application/ports/NotificationReader.js'
import * as NotificationResponseMapper from './NotificationResponseMapper.js'

const toUnreadCountResponse = (unreadCount: UnreadNotificationCount) => ({ unreadCount })

export const layer = HttpApiBuilder.group(ServerApi, 'Notifications', handlers =>
  handlers
    .handle('GetNotifications', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          NotificationReader.use(notificationReader => notificationReader.findPage(user.id, query)),
        ),
        Effect.map(page => mapCursorPage(page, NotificationResponseMapper.toResponse)),
        Effect.catchTags({ InvalidCursor: () => invalidCursor }),
      ),
    )
    .handle('GetUnreadNotificationCount', () =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          NotificationReader.use(notificationReader => notificationReader.countUnread(user.id)),
        ),
        Effect.map(toUnreadCountResponse),
      ),
    )
    .handle('MarkNotificationRead', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          MarkNotificationReadCommand.execute({
            userId: user.id,
            notificationId: params.notificationId,
          }),
        ),
        Effect.map(toUnreadCountResponse),
        Effect.catchTags({ NotificationNotFound: () => Effect.fail(new NotificationNotFound()) }),
      ),
    )
    .handle('MarkAllNotificationsRead', () =>
      CurrentUser.pipe(
        Effect.flatMap(user => MarkAllNotificationsReadCommand.execute(user.id)),
        Effect.map(toUnreadCountResponse),
      ),
    ),
)
