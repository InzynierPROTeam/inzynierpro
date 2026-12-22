import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { NotificationId } from '@inzpro/domain/modules/notifications/notification'
import { Context, type DateTime, type Effect } from 'effect'

import type { NewNotification } from '../domain/notification.model.js'
import type { NotificationsWriteError } from './errors.js'

export class NotificationsRepository extends Context.Service<
  NotificationsRepository,
  {
    readonly add: (
      userId: UserId,
      notification: NewNotification,
      createdAt: DateTime.Utc,
    ) => Effect.Effect<void, NotificationsWriteError>
    readonly addToEach: (
      userIds: ReadonlyArray<UserId>,
      notification: NewNotification,
      createdAt: DateTime.Utc,
    ) => Effect.Effect<void, NotificationsWriteError>
    readonly markRead: (
      userId: UserId,
      notificationId: NotificationId,
      readAt: DateTime.Utc,
    ) => Effect.Effect<boolean, NotificationsWriteError>
    readonly markAllRead: (
      userId: UserId,
      readAt: DateTime.Utc,
    ) => Effect.Effect<void, NotificationsWriteError>
    readonly deleteAccountNotifications: (
      userId: UserId,
    ) => Effect.Effect<void, NotificationsWriteError>
  }
>()('api/modules/notifications/NotificationsRepository') {}
