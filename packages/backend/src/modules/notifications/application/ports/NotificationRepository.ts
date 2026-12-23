import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { NotificationId } from '@inzpro/domain/modules/notifications/notification'
import { type Array as Arr, Context, type DateTime, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { NotificationContent } from '../../domain/Notification.js'

export class NotificationRepository extends Context.Service<
  NotificationRepository,
  {
    readonly add: (
      recipientIds: Arr.NonEmptyReadonlyArray<UserId>,
      content: NotificationContent,
      createdAt: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
    readonly markRead: (
      userId: UserId,
      notificationId: NotificationId,
      readAt: DateTime.Utc,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly markAllRead: (
      userId: UserId,
      readAt: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
    readonly deleteByRecipient: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/notifications/NotificationRepository') {}
