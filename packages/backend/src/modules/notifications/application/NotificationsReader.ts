import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  NotificationPriority,
  UnreadNotificationCount,
} from '@inzpro/domain/modules/notifications/notification'
import { Context, type Effect } from 'effect'
import type {
  CursorPage,
  CursorPageRequest,
  InvalidCursor,
} from '~backend/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { Notification } from '../domain/NotificationModel.js'

export type NotificationsPageRequest = CursorPageRequest & {
  readonly priority?: NotificationPriority | undefined
}

export class NotificationsReader extends Context.Service<
  NotificationsReader,
  {
    readonly notifications: (
      userId: UserId,
      page: NotificationsPageRequest,
    ) => Effect.Effect<CursorPage<Notification>, InfrastructureError | InvalidCursor>
    readonly unreadCount: (
      userId: UserId,
    ) => Effect.Effect<UnreadNotificationCount, InfrastructureError>
  }
>()('api/modules/notifications/NotificationsReader') {}
