import type { CursorPage } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  NotificationPriority,
  UnreadNotificationCount,
} from '@inzpro/domain/modules/notifications/notification'
import { Context, type Effect } from 'effect'
import type {
  CursorPageRequest,
  InvalidCursor,
} from '~backend/runtime/database/CursorPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { Notification } from '../../domain/Notification.js'

export type NotificationPageRequest = CursorPageRequest & {
  readonly priority?: NotificationPriority | undefined
}

export class NotificationReader extends Context.Service<
  NotificationReader,
  {
    readonly findPage: (
      userId: UserId,
      request: NotificationPageRequest,
    ) => Effect.Effect<CursorPage<Notification>, InfrastructureError | InvalidCursor>
    readonly countUnread: (
      userId: UserId,
    ) => Effect.Effect<UnreadNotificationCount, InfrastructureError>
  }
>()('backend/notifications/NotificationReader') {}
