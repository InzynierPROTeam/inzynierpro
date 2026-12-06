import type {
  GetNotificationsRequest,
  GetUnreadNotificationCountRequest,
} from '@inzpro/api-client/modules/notifications'
import type { UserId } from '@inzpro/domain/modules/identity/user'

export const notificationKeys = {
  all: ['notifications'] as const,
  account: (userId: UserId) => [...notificationKeys.all, 'account', userId] as const,
  lists: (userId: UserId) => [...notificationKeys.account(userId), 'lists'] as const,
  getNotifications: (userId: UserId, req: GetNotificationsRequest) =>
    [...notificationKeys.lists(userId), 'getNotifications', req] as const,
  getNotificationsInfinite: (userId: UserId, req: GetNotificationsRequest) =>
    [...notificationKeys.lists(userId), 'getNotificationsInfinite', req] as const,
  getUnreadNotificationCount: (userId: UserId, req: GetUnreadNotificationCountRequest) =>
    [...notificationKeys.account(userId), 'getUnreadNotificationCount', req] as const,
}
