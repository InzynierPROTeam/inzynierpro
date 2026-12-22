import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { NotificationId } from '@inzpro/domain/modules/notifications/notification'
import { Context, type DateTime, type Effect } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { NewNotification } from '../domain/NotificationModel.js'

export class NotificationsRepository extends Context.Service<
  NotificationsRepository,
  {
    readonly add: (
      userId: UserId,
      notification: NewNotification,
      createdAt: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
    readonly addToEach: (
      userIds: ReadonlyArray<UserId>,
      notification: NewNotification,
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
    readonly deleteAccountNotifications: (
      userId: UserId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/notifications/NotificationsRepository') {}
