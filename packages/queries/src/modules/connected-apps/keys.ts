import type { ListConnectedAppsRequest } from '@inzpro/api-client/modules/connected-apps'
import type { UserId } from '@inzpro/domain/modules/identity/user'

export const connectedAppKeys = {
  all: ['connected-apps'] as const,
  account: (userId: UserId) => [...connectedAppKeys.all, userId] as const,
  list: (userId: UserId, req: ListConnectedAppsRequest) =>
    [...connectedAppKeys.account(userId), 'list', req] as const,
}
