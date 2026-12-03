import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { UnreadNotificationCount } from '@inzpro/domain/modules/notifications/notification'
import { Context, type Effect } from 'effect'
import type { CursorPage, CursorPageRequest, InvalidCursor } from '~api/lib/cursor-pagination.js'

import type { Notification } from '../domain/notification.model.js'
import type { NotificationsReadError } from './errors.js'

export class NotificationsReader extends Context.Service<
  NotificationsReader,
  {
    readonly notifications: (
      userId: UserId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<Notification>, NotificationsReadError | InvalidCursor>
    readonly unreadCount: (
      userId: UserId,
    ) => Effect.Effect<UnreadNotificationCount, NotificationsReadError>
  }
>()('api/modules/notifications/NotificationsReader') {}
